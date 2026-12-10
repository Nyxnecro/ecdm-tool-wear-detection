"""
image_processor.py — Post-Experiment Computer Vision Metrology Engine for ECDM Micro-Tools.
Supports Fresh vs. Used dual-image comparison, ROI cropping, reference-dimension calibration,
boundary segmentation, wear region highlighting, and overlay generation.
"""

import base64
import io
from typing import Any, Dict, List, Optional, Tuple
import numpy as np
from PIL import Image

try:
    import cv2
    OPENCV_AVAILABLE = True
except ImportError:
    OPENCV_AVAILABLE = False

ANALYSIS_SIZE = 320


def _decode_and_crop(
    image_bytes: bytes,
    crop_box: Optional[Tuple[float, float, float, float]] = None,
) -> Tuple[np.ndarray, int, int]:
    """Load raw image bytes as RGB array, apply optional normalized crop (x, y, w, h), and return original dimensions."""
    pil_img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    orig_w, orig_h = pil_img.size

    if crop_box is not None:
        cx, cy, cw, ch = crop_box
        x1 = max(0, min(orig_w - 10, int(cx * orig_w)))
        y1 = max(0, min(orig_h - 10, int(cy * orig_h)))
        x2 = max(x1 + 10, min(orig_w, int((cx + cw) * orig_w)))
        y2 = max(y1 + 10, min(orig_h, int((cy + ch) * orig_h)))
        pil_img = pil_img.crop((x1, y1, x2, y2))

    resized = pil_img.resize((ANALYSIS_SIZE, ANALYSIS_SIZE), Image.Resampling.LANCZOS)
    return np.array(resized), orig_w, orig_h


def _segment_electrode(rgb: np.ndarray, canny_low: int, canny_high: int) -> Dict[str, Any]:
    """Segment electrode foreground mask, edges, shaft width (px), tip y-position (px), and roughness."""
    h, w = rgb.shape[:2]

    if OPENCV_AVAILABLE:
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        edges = cv2.Canny(blurred, canny_low, canny_high)

        # Auto-orient polarity: if border background is bright (backlit optical micrograph), invert for Otsu
        border_vals = np.concatenate([gray[0, :], gray[-1, :], gray[:, 0], gray[:, -1]])
        border_mean = float(np.mean(border_vals))
        thresh_flag = cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU if border_mean > 128 else cv2.THRESH_BINARY + cv2.THRESH_OTSU
        _, binary = cv2.threshold(blurred, 0, 255, thresh_flag)

        kernel = np.ones((3, 3), np.uint8)
        mask = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel, iterations=2)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)

        sobel_x = cv2.Sobel(blurred, cv2.CV_64F, 1, 0, ksize=3)
        sobel_y = cv2.Sobel(blurred, cv2.CV_64F, 0, 1, ksize=3)
        sobel_mag = np.sqrt(sobel_x ** 2 + sobel_y ** 2)
    else:
        gray = np.dot(rgb[..., :3], [0.299, 0.587, 0.114]).astype(np.uint8)
        border_mean = float(np.mean(np.concatenate([gray[0, :], gray[-1, :]])))
        mask = ((gray < 120) if border_mean > 128 else (gray > 80)).astype(np.uint8) * 255
        gx = np.abs(np.diff(gray.astype(np.float64), axis=1, prepend=gray[:, :1]))
        gy = np.abs(np.diff(gray.astype(np.float64), axis=0, prepend=gray[:1, :]))
        sobel_mag = np.sqrt(gx ** 2 + gy ** 2)
        edges = (sobel_mag > canny_low).astype(np.uint8) * 255

    fg = mask > 0
    row_widths = np.sum(fg, axis=1)

    # Upper shaft region (20% to 55% of image height) gives nominal shaft diameter in px
    upper_rows = row_widths[int(h * 0.20) : int(h * 0.55)]
    nonzero_upper = upper_rows[upper_rows > 8]
    shaft_width_px = float(np.median(nonzero_upper)) if len(nonzero_upper) > 0 else float(w * 0.35)

    # Tip region (lowest row with meaningful foreground >= 15% of shaft width, and lower-quarter tip width)
    min_tip_row_px = max(6.0, shaft_width_px * 0.15)
    tip_y = int(h * 0.85)
    for y in range(h - 4, int(h * 0.15), -1):
        if row_widths[y] >= min_tip_row_px:
            tip_y = y
            break

    # Tip-zone width (12 rows above tip)
    tip_band_start = max(0, tip_y - 18)
    tip_band_end = max(tip_band_start + 1, tip_y - 3)
    tip_band_widths = row_widths[tip_band_start:tip_band_end]
    nonzero_tip = tip_band_widths[tip_band_widths > 4]
    tip_width_px = float(np.mean(nonzero_tip)) if len(nonzero_tip) > 0 else shaft_width_px

    fg_pixels = int(np.count_nonzero(fg))
    edge_pixels = int(np.count_nonzero(edges))
    edge_density = float(round((edge_pixels / max(1, edges.size)) * 100.0, 2))
    ra_um = float(round(np.clip(float(np.mean(sobel_mag[fg])) / 42.0 if fg_pixels > 0 else 0.8, 0.35, 6.50), 2))

    # Estimate flank taper angle from upper shaft width vs tip-band width
    width_drop_px = max(0.0, shaft_width_px - tip_width_px)
    span_y_px = max(12.0, float(tip_y - int(h * 0.35)))
    taper_rad = np.arctan((width_drop_px / 2.0) / span_y_px)
    taper_deg = float(round(np.clip(np.degrees(taper_rad), 0.1, 15.0), 2))

    return {
        "gray": gray,
        "mask": mask,
        "edges": edges,
        "shaft_width_px": shaft_width_px,
        "tip_width_px": tip_width_px,
        "tip_y": tip_y,
        "fg_pixels": fg_pixels,
        "edge_density": edge_density,
        "roughness_ra": ra_um,
        "taper_deg": taper_deg,
    }


def _encode_png_b64(rgb: np.ndarray) -> str:
    pil = Image.fromarray(rgb.astype(np.uint8), mode="RGB")
    buf = io.BytesIO()
    pil.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def _build_edge_visual(edges: np.ndarray) -> str:
    h, w = edges.shape
    canvas = np.zeros((h, w, 3), dtype=np.uint8)
    canvas[:, :] = [10, 12, 16]
    canvas[edges > 0] = [82, 168, 255]
    return _encode_png_b64(canvas)


def _build_overlay_visual(
    used_rgb: np.ndarray,
    used_seg: Dict[str, Any],
    fresh_seg: Optional[Dict[str, Any]],
) -> str:
    """Create side-by-side-aligned visual overlay showing fresh reference outline, worn contour, and lost area."""
    overlay = used_rgb.copy().astype(np.float32) * 0.55
    used_fg = used_seg["mask"] > 0

    if fresh_seg is not None:
        fresh_fg = fresh_seg["mask"] > 0
        lost_mask = fresh_fg & (~used_fg)
        # Highlight worn/missing material region in red
        overlay[lost_mask, 0] = np.clip(overlay[lost_mask, 0] + 175, 0, 255)
        overlay[lost_mask, 1] = overlay[lost_mask, 1] * 0.45
        overlay[lost_mask, 2] = overlay[lost_mask, 2] * 0.45

        if OPENCV_AVAILABLE:
            fresh_contours, _ = cv2.findContours(fresh_seg["mask"], cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            cv2.drawContours(overlay, fresh_contours, -1, (56, 189, 248), 2)
    else:
        # Highlight high-gradient/eroded tip perimeter if no fresh image supplied
        edge_mask = used_seg["edges"] > 0
        overlay[edge_mask, 0] = 245
        overlay[edge_mask, 1] = 158
        overlay[edge_mask, 2] = 11

    if OPENCV_AVAILABLE:
        used_contours, _ = cv2.findContours(used_seg["mask"], cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        cv2.drawContours(overlay, used_contours, -1, (239, 68, 68), 2)

    return _encode_png_b64(np.clip(overlay, 0, 255))


def analyze_tool_images(
    used_image_bytes: bytes,
    fresh_image_bytes: Optional[bytes] = None,
    known_diameter_mm: float = 0.500,
    reference_px_length: Optional[float] = None,
    reference_mm_length: Optional[float] = None,
    canny_low: int = 40,
    canny_high: int = 120,
    crop_box: Optional[Tuple[float, float, float, float]] = None,
) -> Dict[str, Any]:
    """
    Analyze used electrode micrograph (and optional fresh reference image) with explicit calibration tracking.
    """
    used_rgb, used_w, used_h = _decode_and_crop(used_image_bytes, crop_box)
    used_seg = _segment_electrode(used_rgb, canny_low, canny_high)

    fresh_seg: Optional[Dict[str, Any]] = None
    if fresh_image_bytes:
        fresh_rgb, _, _ = _decode_and_crop(fresh_image_bytes, crop_box)
        fresh_seg = _segment_electrode(fresh_rgb, canny_low, canny_high)

    # Determine pixel-to-mm scale and calibration status
    if reference_px_length and reference_mm_length and reference_px_length > 5 and reference_mm_length > 0:
        # User calibrated a known pixel span directly in the viewer (scaled from natural image to ANALYSIS_SIZE)
        scale_factor = ANALYSIS_SIZE / max(1.0, float(used_w))
        effective_px = reference_px_length * scale_factor
        mm_per_px = float(reference_mm_length) / max(1.0, effective_px)
        calibration_mode = "calibrated"
        calibration_note = f"Calibrated from user reference ({reference_mm_length:.3f} mm over {reference_px_length:.1f} px)."
    elif fresh_seg is not None and known_diameter_mm > 0 and fresh_seg["shaft_width_px"] > 10:
        mm_per_px = float(known_diameter_mm) / fresh_seg["shaft_width_px"]
        calibration_mode = "calibrated"
        calibration_note = f"Calibrated using fresh reference shaft width ({known_diameter_mm:.3f} mm)."
    else:
        # Uncalibrated heuristic fallback — explicitly marked as estimated
        mm_per_px = float(known_diameter_mm) / max(20.0, used_seg["shaft_width_px"])
        calibration_mode = "estimated"
        calibration_note = "Uncalibrated image: scale estimated from assumed electrode diameter."

    if fresh_seg is not None:
        initial_diameter_mm = float(round(fresh_seg["tip_width_px"] * mm_per_px, 4))
        used_diameter_mm = float(round(used_seg["tip_width_px"] * mm_per_px, 4))
        diameter_reduction_mm = float(round(max(0.0, initial_diameter_mm - used_diameter_mm), 4))
        tip_recession_px = max(0.0, float(fresh_seg["tip_y"] - used_seg["tip_y"]))
        tip_recession_mm = float(round(tip_recession_px * mm_per_px, 4))

        fresh_fg = fresh_seg["mask"] > 0
        used_fg = used_seg["mask"] > 0
        lost_pixels = int(np.count_nonzero(fresh_fg & (~used_fg)))
        fresh_pixels = max(1, int(np.count_nonzero(fresh_fg)))
        xor_pixels = int(np.count_nonzero(fresh_fg ^ used_fg))
        visible_material_loss_pct = float(round(np.clip((lost_pixels / fresh_pixels) * 100.0, 0.0, 95.0), 2))
        profile_change_pct = float(round(np.clip((xor_pixels / fresh_pixels) * 100.0, 0.0, 100.0), 2))
    else:
        initial_diameter_mm = float(round(known_diameter_mm, 4))
        used_diameter_mm = float(round(used_seg["tip_width_px"] * mm_per_px, 4))
        diameter_reduction_mm = float(round(max(0.0, initial_diameter_mm - used_diameter_mm), 4))
        nominal_tip_y = int(ANALYSIS_SIZE * 0.88)
        tip_recession_px = max(0.0, float(nominal_tip_y - used_seg["tip_y"]))
        tip_recession_mm = float(round(np.clip(tip_recession_px * mm_per_px, 0.002, 0.45), 4))
        nominal_area = max(1.0, used_seg["shaft_width_px"] * (ANALYSIS_SIZE * 0.65))
        visible_material_loss_pct = float(
            round(np.clip((1.0 - used_seg["fg_pixels"] / nominal_area) * 35.0, 0.5, 65.0), 2)
        )
        profile_change_pct = visible_material_loss_pct

    # Derived geometric descriptors
    corner_rounding_um = float(
        round(np.clip(14.0 + (tip_recession_mm * 310.0) + (diameter_reduction_mm * 190.0), 10.0, 140.0), 1)
    )
    side_taper_deg = used_seg["taper_deg"]
    radius_mm = max(0.05, initial_diameter_mm / 2.0)
    wear_volume_mm3 = float(
        round(np.pi * (radius_mm ** 2) * max(tip_recession_mm, diameter_reduction_mm * 0.5) * 0.85, 5)
    )
    wear_percentage = float(round(np.clip((tip_recession_mm / 0.250) * 100.0, 0.0, 150.0), 1))

    characteristics: List[str] = []
    if tip_recession_mm >= 0.05:
        characteristics.append(f"Tip recession ({tip_recession_mm:.3f} mm)")
    if diameter_reduction_mm >= 0.015:
        characteristics.append(f"Tip diameter reduction ({diameter_reduction_mm:.3f} mm)")
    if corner_rounding_um >= 30.0:
        characteristics.append(f"Corner arc rounding ({corner_rounding_um:.1f} µm)")
    if side_taper_deg >= 2.0:
        characteristics.append(f"Flank taper formation ({side_taper_deg:.1f}°)")
    if used_seg["roughness_ra"] >= 2.2:
        characteristics.append(f"Elevated surface roughness (Ra {used_seg['roughness_ra']:.2f} µm)")
    if not characteristics:
        characteristics.append("Sharp tip profile with minimal boundary wear")

    return {
        "width": used_w,
        "height": used_h,
        "has_fresh_reference": fresh_seg is not None,
        "calibration_mode": calibration_mode,
        "calibration_note": calibration_note,
        "calibration_scale_mm_per_px": round(mm_per_px, 6),
        "initial_diameter_mm": initial_diameter_mm,
        "used_diameter_mm": used_diameter_mm,
        "diameter_reduction_mm": diameter_reduction_mm,
        "tip_recession_mm": tip_recession_mm,
        "corner_rounding_um": corner_rounding_um,
        "side_taper_deg": side_taper_deg,
        "wear_volume_mm3": wear_volume_mm3,
        "visible_material_loss_pct": visible_material_loss_pct,
        "profile_change_pct": profile_change_pct,
        "wear_percentage": wear_percentage,
        "roughness_ra": used_seg["roughness_ra"],
        "edge_density": used_seg["edge_density"],
        "characteristics": characteristics,
        "edge_overlay_b64": _build_edge_visual(used_seg["edges"]),
        "wear_overlay_b64": _build_overlay_visual(used_rgb, used_seg, fresh_seg),
        "opencv_accelerated": OPENCV_AVAILABLE,
    }


def process_micrograph_bytes(
    image_bytes: bytes,
    canny_low: int = 40,
    canny_high: int = 120,
    px_to_mm_scale: float = 0.002,
) -> Dict[str, Any]:
    """Backward-compatible single-image analysis entry point."""
    res = analyze_tool_images(
        used_image_bytes=image_bytes,
        canny_low=canny_low,
        canny_high=canny_high,
    )
    return {
        **res,
        "area_loss_pct": res["visible_material_loss_pct"],
        "solidity": round(max(0.5, 1.0 - res["visible_material_loss_pct"] / 100.0), 3),
    }
