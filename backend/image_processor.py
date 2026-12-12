"""
image_processor.py — Post-Experiment Computer Vision Metrology Engine for ECDM Micro-Tools.
Supports Fresh vs. Used dual-image comparison, ROI cropping, reference-dimension calibration,
Canny & Sobel edge extraction, thresholding (Otsu/Manual/Adaptive), morphological erosion/dilation,
wear region highlighting, and overlay generation.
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


def _otsu_threshold_numpy(gray: np.ndarray) -> int:
    hist, _ = np.histogram(gray.ravel(), bins=256, range=(0, 256))
    total = gray.size
    sum_total = float(np.dot(np.arange(256), hist))
    sum_b = 0.0
    w_b = 0
    max_var = -1.0
    thresh = 120
    for t in range(256):
        w_b += int(hist[t])
        if w_b == 0:
            continue
        w_f = total - w_b
        if w_f == 0:
            break
        sum_b += t * int(hist[t])
        m_b = sum_b / w_b
        m_f = (sum_total - sum_b) / w_f
        var_between = w_b * w_f * ((m_b - m_f) ** 2)
        if var_between > max_var:
            max_var = var_between
            thresh = t
    return thresh


def _segment_electrode(
    rgb: np.ndarray,
    canny_low: int,
    canny_high: int,
    edge_method: str = "canny",
    threshold_mode: str = "otsu",
    manual_threshold: int = 120,
    morphology_mode: str = "open_close",
    morph_iterations: int = 1,
) -> Dict[str, Any]:
    """Segment electrode mask using configured thresholding & morphology, and compute Canny & Sobel maps."""
    h, w = rgb.shape[:2]
    iters = max(1, min(4, int(morph_iterations)))

    if OPENCV_AVAILABLE:
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)

        # Canny edges
        canny_edges = cv2.Canny(blurred, canny_low, canny_high)

        # Sobel gradient magnitude (0-255 uint8)
        sobel_x = cv2.Sobel(blurred, cv2.CV_64F, 1, 0, ksize=3)
        sobel_y = cv2.Sobel(blurred, cv2.CV_64F, 0, 1, ksize=3)
        sobel_mag = np.sqrt(sobel_x ** 2 + sobel_y ** 2)
        sobel_norm = np.clip((sobel_mag / max(1.0, float(np.max(sobel_mag)))) * 255.0, 0, 255).astype(np.uint8)
        sobel_binary = ((sobel_norm > max(20, canny_low)).astype(np.uint8)) * 255

        # Determine background polarity from interior vertical margins (x: 4..9 and w-9..w-4)
        y_lo, y_hi = int(h * 0.08), max(int(h * 0.10), int(h * 0.88))
        lr_border = np.concatenate([gray[y_lo:y_hi, 4:9].ravel(), gray[y_lo:y_hi, max(1, w - 9) : w - 4].ravel()])
        bright_bg = float(np.median(lr_border)) > 128.0

        if threshold_mode == "manual":
            t_flag = cv2.THRESH_BINARY_INV if bright_bg else cv2.THRESH_BINARY
            _, binary = cv2.threshold(blurred, int(np.clip(manual_threshold, 5, 250)), 255, t_flag)
        elif threshold_mode == "adaptive":
            a_type = cv2.THRESH_BINARY_INV if bright_bg else cv2.THRESH_BINARY
            binary = cv2.adaptiveThreshold(blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, a_type, 21, 4)
        else:
            t_flag = (cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU) if bright_bg else (cv2.THRESH_BINARY + cv2.THRESH_OTSU)
            _, binary = cv2.threshold(blurred, 0, 255, t_flag)

        kernel = np.ones((3, 3), np.uint8)
        if morphology_mode == "erosion":
            mask = cv2.erode(binary, kernel, iterations=iters)
        elif morphology_mode == "dilation":
            mask = cv2.dilate(binary, kernel, iterations=iters)
        elif morphology_mode == "open_close":
            mask = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel, iterations=max(1, iters))
            mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((3, 7), np.uint8), iterations=1)
            mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)
        else:
            mask = binary

        # Sanity flip: electrode must never occupy the entire surrounding frame / left+right background edges
        lr_edge_fg = float(np.mean(np.concatenate([mask[:, 1] > 0, mask[:, -2] > 0])))
        total_fg_ratio = float(np.count_nonzero(mask)) / max(1, mask.size)
        if total_fg_ratio > 0.65 or (lr_edge_fg > 0.55 and total_fg_ratio > 0.35):
            mask = 255 - mask

        # Drop thin 1-3px full-width/full-height frame border artifact lines at outer perimeter
        for br in [0, 1, 2, h - 3, h - 2, h - 1]:
            if 0 <= br < h and int(np.count_nonzero(mask[br, :])) > int(w * 0.78):
                mask[br, :] = 0
        for bc in [0, 1, 2, w - 3, w - 2, w - 1]:
            if 0 <= bc < w and int(np.count_nonzero(mask[:, bc])) > int(h * 0.75):
                mask[:, bc] = 0

        # Connected-component filter: drop tiny speckles and thin full-width SEM text/scale bars
        num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
        if num_labels > 1:
            valid_areas: List[Tuple[int, int]] = []
            for lbl in range(1, num_labels):
                comp_w = int(stats[lbl, cv2.CC_STAT_WIDTH])
                comp_h = int(stats[lbl, cv2.CC_STAT_HEIGHT])
                comp_area = int(stats[lbl, cv2.CC_STAT_AREA])
                is_caption_bar = comp_w > int(w * 0.78) and comp_h < int(h * 0.14)
                if not is_caption_bar:
                    valid_areas.append((lbl, comp_area))
            if not valid_areas:
                valid_areas = [(lbl, int(stats[lbl, cv2.CC_STAT_AREA])) for lbl in range(1, num_labels)]
            max_area = max(area for _, area in valid_areas)
            keep_min = max(35, int(max_area * 0.08))
            cleaned = np.zeros_like(mask)
            for lbl, area in valid_areas:
                if area >= keep_min:
                    cleaned[labels == lbl] = 255
            if np.count_nonzero(cleaned) > 0:
                mask = cleaned

        if edge_method == "sobel":
            edges = sobel_binary
        elif edge_method == "combined":
            edges = cv2.bitwise_or(canny_edges, sobel_binary)
        else:
            edges = canny_edges

        # Optional erosion on edge mask if user specifically selected erosion
        if morphology_mode == "erosion" and edge_method != "sobel":
            eroded_grad = cv2.morphologyEx(mask, cv2.MORPH_GRADIENT, kernel)
            edges = cv2.bitwise_or(edges, eroded_grad)
    else:
        gray = np.dot(rgb[..., :3], [0.299, 0.587, 0.114]).astype(np.uint8)
        y_lo, y_hi = int(h * 0.08), max(int(h * 0.10), int(h * 0.88))
        lr_border = np.concatenate([gray[y_lo:y_hi, 1:5].ravel(), gray[y_lo:y_hi, max(1, w - 5) : w - 1].ravel()])
        bright_bg = float(np.median(lr_border)) > 128.0
        t_val = int(manual_threshold) if threshold_mode == "manual" else _otsu_threshold_numpy(gray)
        mask = ((gray < t_val) if bright_bg else (gray > t_val)).astype(np.uint8) * 255
        lr_edge_fg = float(np.mean(np.concatenate([mask[:, 1] > 0, mask[:, -2] > 0])))
        total_fg_ratio = float(np.count_nonzero(mask)) / max(1, mask.size)
        if total_fg_ratio > 0.65 or (lr_edge_fg > 0.55 and total_fg_ratio > 0.35):
            mask = 255 - mask

        gx = np.abs(np.diff(gray.astype(np.float64), axis=1, prepend=gray[:, :1]))
        gy = np.abs(np.diff(gray.astype(np.float64), axis=0, prepend=gray[:1, :]))
        sobel_mag = np.sqrt(gx ** 2 + gy ** 2)
        sobel_norm = np.clip((sobel_mag / max(1.0, float(np.max(sobel_mag)))) * 255.0, 0, 255).astype(np.uint8)
        canny_edges = (sobel_mag > canny_low).astype(np.uint8) * 255
        sobel_binary = (sobel_norm > max(20, canny_low)).astype(np.uint8) * 255
        edges = sobel_binary if edge_method == "sobel" else (np.maximum(canny_edges, sobel_binary) if edge_method == "combined" else canny_edges)

    fg = mask > 0
    row_widths = np.sum(fg, axis=1)

    # Detect electrode orientation: base at top ('down') vs base at bottom ('up')
    top_slice = row_widths[int(h * 0.05) : int(h * 0.25)]
    bot_slice = row_widths[int(h * 0.75) : int(h * 0.95)]
    top_nz = top_slice[top_slice > 4]
    bot_nz = bot_slice[bot_slice > 4]
    top_w = float(np.mean(top_nz)) if len(top_nz) >= 3 else 0.0
    bot_w = float(np.mean(bot_nz)) if len(bot_nz) >= 3 else 0.0

    if bot_w > top_w * 1.15:
        orientation = "up"
    elif top_w > bot_w * 1.15:
        orientation = "down"
    else:
        top_touch = int(np.sum(fg[:5, :]))
        bot_touch = int(np.sum(fg[-5:, :]))
        orientation = "up" if bot_touch > top_touch else "down"

    if orientation == "up":
        shaft_rows = row_widths[int(h * 0.55) : int(h * 0.88)]
        nz_shaft = shaft_rows[shaft_rows > 8]
        shaft_width_px = float(np.median(nz_shaft)) if len(nz_shaft) > 0 else float(w * 0.35)
        min_tip_row_px = max(7.0, shaft_width_px * 0.15)
        tip_y = int(h * 0.15)
        for y in range(4, int(h * 0.86)):
            if (
                row_widths[y] >= min_tip_row_px
                and row_widths[y + 1] >= min_tip_row_px
                and row_widths[y + 2] >= min_tip_row_px
            ):
                tip_y = y
                break
        tip_band_start = min(h - 1, tip_y + 4)
        tip_band_end = min(h, tip_y + 18)
        tip_band_widths = row_widths[tip_band_start:tip_band_end]
        nonzero_tip = tip_band_widths[tip_band_widths >= max(5.0, shaft_width_px * 0.12)]
        tip_width_px = float(np.median(nonzero_tip)) if len(nonzero_tip) > 0 else shaft_width_px
        shoulder_y = tip_y
        for y in range(tip_y, int(h * 0.90)):
            if row_widths[y] >= shaft_width_px * 0.78:
                shoulder_y = y
                break
        span_y_px = max(12.0, float(int(h * 0.70) - tip_y))
    else:
        shaft_rows = row_widths[int(h * 0.15) : int(h * 0.50)]
        nz_shaft = shaft_rows[shaft_rows > 8]
        shaft_width_px = float(np.median(nz_shaft)) if len(nz_shaft) > 0 else float(w * 0.35)
        min_tip_row_px = max(7.0, shaft_width_px * 0.15)
        tip_y = int(h * 0.85)
        for y in range(h - 4, int(h * 0.14), -1):
            if (
                row_widths[y] >= min_tip_row_px
                and row_widths[y - 1] >= min_tip_row_px
                and row_widths[y - 2] >= min_tip_row_px
            ):
                tip_y = y
                break
        tip_band_start = max(0, tip_y - 18)
        tip_band_end = max(tip_band_start + 1, tip_y - 4)
        tip_band_widths = row_widths[tip_band_start:tip_band_end]
        nonzero_tip = tip_band_widths[tip_band_widths >= max(5.0, shaft_width_px * 0.12)]
        tip_width_px = float(np.median(nonzero_tip)) if len(nonzero_tip) > 0 else shaft_width_px
        shoulder_y = tip_y
        for y in range(tip_y, int(h * 0.10), -1):
            if row_widths[y] >= shaft_width_px * 0.78:
                shoulder_y = y
                break
        span_y_px = max(12.0, float(tip_y - int(h * 0.35)))

    fg_pixels = int(np.count_nonzero(fg))
    xs = np.where(fg)[1]
    centroid_x = float(np.mean(xs)) if len(xs) > 0 else float(w * 0.5)
    edge_pixels = int(np.count_nonzero(edges))
    edge_density = float(round((edge_pixels / max(1, edges.size)) * 100.0, 2))
    ra_um = float(round(np.clip(float(np.mean(sobel_mag[fg])) / 42.0 if fg_pixels > 0 else 0.8, 0.35, 6.50), 2))

    width_drop_px = max(0.0, shaft_width_px - tip_width_px)
    taper_rad = np.arctan((width_drop_px / 2.0) / span_y_px)
    taper_deg = float(round(np.clip(np.degrees(taper_rad), 0.1, 15.0), 2))

    return {
        "gray": gray,
        "mask": mask,
        "edges": edges,
        "canny_edges": canny_edges,
        "sobel_norm": sobel_norm,
        "orientation": orientation,
        "centroid_x": centroid_x,
        "shaft_width_px": shaft_width_px,
        "tip_width_px": tip_width_px,
        "tip_y": tip_y,
        "shoulder_y": shoulder_y,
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


def _build_edge_visual(edges: np.ndarray, rgb_color: Tuple[int, int, int] = (82, 168, 255)) -> str:
    h, w = edges.shape
    canvas = np.zeros((h, w, 3), dtype=np.uint8)
    canvas[:, :] = [10, 12, 16]
    canvas[edges > 0] = list(rgb_color)
    return _encode_png_b64(canvas)


def _build_sobel_visual(sobel_norm: np.ndarray) -> str:
    h, w = sobel_norm.shape
    canvas = np.zeros((h, w, 3), dtype=np.uint8)
    # Amber-cyan gradient magnitude map
    canvas[:, :, 0] = np.clip(sobel_norm * 1.1, 0, 255).astype(np.uint8)
    canvas[:, :, 1] = np.clip(sobel_norm * 0.72, 0, 255).astype(np.uint8)
    canvas[:, :, 2] = np.clip(255 - sobel_norm * 0.4, 15, 110).astype(np.uint8)
    canvas[sobel_norm < 12] = [10, 12, 16]
    return _encode_png_b64(canvas)


def _build_threshold_visual(mask: np.ndarray) -> str:
    h, w = mask.shape
    canvas = np.zeros((h, w, 3), dtype=np.uint8)
    canvas[:, :] = [10, 12, 16]
    canvas[mask > 0] = [226, 232, 240]
    return _encode_png_b64(canvas)


def _align_fresh_mask(
    used_seg: Dict[str, Any],
    fresh_seg: Dict[str, Any],
    cross_scale: bool = False,
) -> np.ndarray:
    """Align fresh mask vertically, normalize shaft scale if camera crops differ, and center horizontally."""
    mask = fresh_seg["mask"].copy()
    h, w = mask.shape
    flipped = fresh_seg["orientation"] != used_seg["orientation"]
    if flipped:
        mask = mask[::-1, :]

    f_shaft = max(12.0, float(fresh_seg["shaft_width_px"]))
    u_shaft = max(12.0, float(used_seg["shaft_width_px"]))
    scale_ratio = u_shaft / f_shaft

    # Scale horizontally when shaft pixel widths differ (>8%) or aspect/crops differ
    if (abs(scale_ratio - 1.0) > 0.08 or cross_scale) and 0.4 <= scale_ratio <= 4.0:
        new_w = max(16, int(round(w * scale_ratio)))
        if OPENCV_AVAILABLE:
            scaled = cv2.resize(mask, (new_w, h), interpolation=cv2.INTER_NEAREST)
        else:
            scaled = np.array(Image.fromarray(mask).resize((new_w, h), Image.Resampling.NEAREST))
        nz_x = np.where(scaled > 0)[1]
        scaled_cx = float(np.mean(nz_x)) if len(nz_x) > 0 else new_w * 0.5
        shift_x = int(round(used_seg["centroid_x"] - scaled_cx))
        out = np.zeros((h, w), dtype=np.uint8)
        for dx in range(w):
            sx = dx - shift_x
            if 0 <= sx < new_w:
                out[:, dx] = scaled[:, sx]
    else:
        shift_x = int(round(used_seg["centroid_x"] - fresh_seg["centroid_x"]))
        if abs(shift_x) > 4:
            out = np.zeros_like(mask)
            if 0 < shift_x < w:
                out[:, shift_x:] = mask[:, : w - shift_x]
            elif shift_x < 0 and abs(shift_x) < w:
                s = abs(shift_x)
                out[:, : w - s] = mask[:, s:]
        else:
            out = mask

    # In cross-scale / unaligned framing, align Fresh tip vertically to Used tip so background sky is not flagged red
    if cross_scale or flipped:
        fresh_tip = (h - 1 - fresh_seg["tip_y"]) if flipped else fresh_seg["tip_y"]
        shift_y = int(round(used_seg["tip_y"] - fresh_tip))
        if abs(shift_y) > 2:
            v_shifted = np.zeros_like(out)
            if shift_y > 0:
                if shift_y < h:
                    v_shifted[shift_y:, :] = out[: h - shift_y, :]
            else:
                sy = abs(shift_y)
                if sy < h:
                    v_shifted[: h - sy, :] = out[sy:, :]
            # Extend base shaft if aligned shift lifted bottom/top slightly inside frame
            if used_seg["orientation"] == "up" and shift_y < 0 and abs(shift_y) < h:
                ref_row = max(0, h - 1 - abs(shift_y) - 2)
                for r in range(ref_row + 1, h):
                    v_shifted[r, :] = v_shifted[ref_row, :]
            elif used_seg["orientation"] == "down" and shift_y > 0 and shift_y < h:
                ref_row = min(h - 1, shift_y + 2)
                for r in range(0, ref_row):
                    v_shifted[r, :] = v_shifted[ref_row, :]
            out = v_shifted

    return out


def _build_overlay_visual(
    used_rgb: np.ndarray,
    used_seg: Dict[str, Any],
    fresh_seg: Optional[Dict[str, Any]],
    cross_scale: bool = False,
) -> str:
    """Create aligned visual overlay showing fresh reference outline, worn contour, and lost area."""
    overlay = used_rgb.copy().astype(np.float32) * 0.55
    used_fg = used_seg["mask"] > 0

    if fresh_seg is not None:
        aligned_fresh_mask = _align_fresh_mask(used_seg, fresh_seg, cross_scale=cross_scale)
        fresh_fg = aligned_fresh_mask > 0
        lost_mask = fresh_fg & (~used_fg)
        overlay[lost_mask, 0] = np.clip(overlay[lost_mask, 0] + 175, 0, 255)
        overlay[lost_mask, 1] = overlay[lost_mask, 1] * 0.45
        overlay[lost_mask, 2] = overlay[lost_mask, 2] * 0.45

        if OPENCV_AVAILABLE:
            fresh_contours, _ = cv2.findContours(aligned_fresh_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            cv2.drawContours(overlay, fresh_contours, -1, (56, 189, 248), 2)
    else:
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
    edge_method: str = "canny",
    threshold_mode: str = "otsu",
    manual_threshold: int = 120,
    morphology_mode: str = "open_close",
    morph_iterations: int = 1,
) -> Dict[str, Any]:
    """
    Analyze used electrode micrograph (and optional fresh reference image) with configurable
    Canny/Sobel edge extraction, thresholding, and morphological erosion/dilation.
    """
    used_rgb, used_w, used_h = _decode_and_crop(used_image_bytes, crop_box)
    used_seg = _segment_electrode(
        used_rgb,
        canny_low=canny_low,
        canny_high=canny_high,
        edge_method=edge_method,
        threshold_mode=threshold_mode,
        manual_threshold=manual_threshold,
        morphology_mode=morphology_mode,
        morph_iterations=morph_iterations,
    )

    fresh_seg: Optional[Dict[str, Any]] = None
    is_cross_scale = False
    if fresh_image_bytes:
        fresh_rgb, fresh_w, fresh_h = _decode_and_crop(fresh_image_bytes, crop_box)
        fresh_seg = _segment_electrode(
            fresh_rgb,
            canny_low=canny_low,
            canny_high=canny_high,
            edge_method=edge_method,
            threshold_mode=threshold_mode,
            manual_threshold=manual_threshold,
            morphology_mode=morphology_mode,
            morph_iterations=morph_iterations,
        )
        shaft_diff = abs(fresh_seg["shaft_width_px"] - used_seg["shaft_width_px"]) / max(
            1.0, fresh_seg["shaft_width_px"], used_seg["shaft_width_px"]
        )
        aspect_diff = abs((fresh_w / max(1.0, fresh_h)) - (used_w / max(1.0, used_h)))
        is_cross_scale = shaft_diff > 0.08 or aspect_diff > 0.15

    if reference_px_length and reference_mm_length and reference_px_length > 5 and reference_mm_length > 0:
        scale_factor = ANALYSIS_SIZE / max(1.0, float(used_w))
        effective_px = reference_px_length * scale_factor
        mm_per_px = float(reference_mm_length) / max(1.0, effective_px)
        fresh_mm_per_px = mm_per_px
        calibration_mode = "calibrated"
        calibration_note = f"Calibrated from user reference ({reference_mm_length:.3f} mm over {reference_px_length:.1f} px)."
    elif fresh_seg is not None and known_diameter_mm > 0 and fresh_seg["shaft_width_px"] > 10:
        fresh_mm_per_px = float(known_diameter_mm) / fresh_seg["shaft_width_px"]
        if is_cross_scale and used_seg["shaft_width_px"] > 15:
            mm_per_px = float(known_diameter_mm) / used_seg["shaft_width_px"]
            calibration_note = (
                f"Cross-scale calibrated from fresh ref & intact shaft ({known_diameter_mm:.3f} mm)."
            )
        else:
            mm_per_px = fresh_mm_per_px
            calibration_note = f"Calibrated using fresh reference shaft width ({known_diameter_mm:.3f} mm)."
        calibration_mode = "calibrated"
    else:
        mm_per_px = float(known_diameter_mm) / max(20.0, used_seg["shaft_width_px"])
        fresh_mm_per_px = mm_per_px
        calibration_mode = "estimated"
        calibration_note = "Uncalibrated image: scale estimated from assumed electrode diameter."

    if fresh_seg is not None:
        initial_diameter_mm = float(round(fresh_seg["tip_width_px"] * fresh_mm_per_px, 4))
        used_diameter_mm = float(round(used_seg["tip_width_px"] * mm_per_px, 4))
        diameter_reduction_mm = float(round(max(0.0, initial_diameter_mm - used_diameter_mm), 4))
        if is_cross_scale:
            # Measure tip recession from Used tool's necking/taper morphology (immune to camera sky offsets)
            if used_seg["tip_width_px"] < used_seg["shaft_width_px"] * 0.78:
                neck_depth_px = abs(float(used_seg["shoulder_y"] - used_seg["tip_y"]))
                width_loss_px = max(0.0, float(used_seg["shaft_width_px"] - used_seg["tip_width_px"]))
                tip_recession_mm = float(round((neck_depth_px * 0.42 + width_loss_px * 0.22) * mm_per_px, 4))
            else:
                width_loss_px = max(0.0, float(used_seg["shaft_width_px"] - used_seg["tip_width_px"]))
                tip_recession_mm = float(round(width_loss_px * mm_per_px * 0.45, 4))
        elif fresh_seg["orientation"] == used_seg["orientation"]:
            if used_seg["orientation"] == "up":
                tip_recession_px = max(0.0, float(used_seg["tip_y"] - fresh_seg["tip_y"]))
            else:
                tip_recession_px = max(0.0, float(fresh_seg["tip_y"] - used_seg["tip_y"]))
            tip_recession_mm = float(round(tip_recession_px * mm_per_px, 4))
        else:
            fresh_len = float(fresh_seg["tip_y"]) if fresh_seg["orientation"] == "down" else float(ANALYSIS_SIZE - fresh_seg["tip_y"])
            used_len = float(used_seg["tip_y"]) if used_seg["orientation"] == "down" else float(ANALYSIS_SIZE - used_seg["tip_y"])
            tip_recession_px = max(0.0, fresh_len - used_len)
            tip_recession_mm = float(round(tip_recession_px * mm_per_px, 4))

        aligned_fresh_mask = _align_fresh_mask(used_seg, fresh_seg, cross_scale=is_cross_scale)
        fresh_fg = aligned_fresh_mask > 0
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
        # Estimate axial recession from tip taper loss rather than top/bottom padding
        tip_recession_mm = float(
            round(np.clip(max(0.0, (used_seg["shaft_width_px"] - used_seg["tip_width_px"]) * mm_per_px * 0.65), 0.0, 0.45), 4)
        )
        nominal_area = max(1.0, used_seg["shaft_width_px"] * (ANALYSIS_SIZE * 0.65))
        visible_material_loss_pct = float(
            round(np.clip((diameter_reduction_mm / max(0.05, initial_diameter_mm)) * 75.0, 0.0, 75.0), 2)
        )
        profile_change_pct = visible_material_loss_pct

    corner_rounding_um = float(
        round(np.clip(14.0 + (tip_recession_mm * 310.0) + (diameter_reduction_mm * 190.0), 10.0, 140.0), 1)
    )
    side_taper_deg = used_seg["taper_deg"]
    radius_mm = max(0.05, initial_diameter_mm / 2.0)
    wear_volume_mm3 = float(
        round(np.pi * (radius_mm ** 2) * max(tip_recession_mm, diameter_reduction_mm * 0.5) * 0.85, 5)
    )
    # Composite equivalent wear captures axial recession & radial thinning without over-escalating minor loss
    radial_ratio = diameter_reduction_mm / max(0.05, initial_diameter_mm * 0.55)
    radial_equiv_mm = radial_ratio * 0.250
    if fresh_seg is not None and tip_recession_mm < 0.08 and visible_material_loss_pct < 16.0:
        radial_equiv_mm = min(radial_equiv_mm, 0.135)
    effective_wear_mm = float(round(max(tip_recession_mm, radial_equiv_mm), 4))
    wear_percentage = float(round(np.clip((effective_wear_mm / 0.250) * 100.0, 0.0, 150.0), 1))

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
        "effective_wear_mm": effective_wear_mm,
        "corner_rounding_um": corner_rounding_um,
        "side_taper_deg": side_taper_deg,
        "wear_volume_mm3": wear_volume_mm3,
        "visible_material_loss_pct": visible_material_loss_pct,
        "profile_change_pct": profile_change_pct,
        "wear_percentage": wear_percentage,
        "roughness_ra": used_seg["roughness_ra"],
        "edge_density": used_seg["edge_density"],
        "characteristics": characteristics,
        "canny_b64": _build_edge_visual(used_seg["canny_edges"], (82, 168, 255)),
        "sobel_b64": _build_sobel_visual(used_seg["sobel_norm"]),
        "threshold_b64": _build_threshold_visual(used_seg["mask"]),
        "edge_overlay_b64": _build_edge_visual(used_seg["edges"], (82, 168, 255)),
        "wear_overlay_b64": _build_overlay_visual(used_rgb, used_seg, fresh_seg, cross_scale=is_cross_scale),
        "processing_summary": f"Edge: {edge_method.upper()} | Threshold: {threshold_mode.upper()} | Morphology: {morphology_mode.upper()} ({morph_iterations}x)",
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
