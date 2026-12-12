"""
main.py — FastAPI Post-Experiment Tool Wear Assessment & Predictive Maintenance API.
"""

from typing import Any, Dict, List, Optional
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel

from database import (
    delete_experiment,
    get_experiment,
    get_tool_passport,
    init_db,
    list_experiments,
    list_tools,
    save_experiment,
    update_experiment,
    upsert_tool,
)
from image_processor import analyze_tool_images, process_micrograph_bytes
from model import model_instance, recommend_maintenance
from report_pdf import generate_experiment_pdf_bytes

app = FastAPI(
    title="ECDM//PULSE Post-Experiment Tool Wear API",
    description="Computer vision wear metrology, AI classification, RUL estimation, experiment database, and lab reporting for ECDM.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


@app.get("/")
def read_root() -> Dict[str, Any]:
    return {
        "service": "ECDM//PULSE Post-Experiment Tool Wear API",
        "status": "online",
        "scope": "Post-experiment image analysis, AI wear classification, RUL prediction, experiment database, and reporting.",
    }


@app.get("/api/status")
def get_status() -> Dict[str, Any]:
    real_exps = list_experiments(include_samples=False)
    all_exps = list_experiments(include_samples=True)
    return {
        "status": "online",
        "engine": "Python FastAPI + OpenCV + Scikit-Learn / XGBoost + SQLite",
        "model": model_instance.get_status(),
        "database": {
            "real_experiments": len(real_exps),
            "sample_experiments": len(all_exps) - len(real_exps),
        },
    }


@app.post("/api/analyze-images")
async def analyze_dual_images(
    used_file: UploadFile = File(...),
    fresh_file: Optional[UploadFile] = File(None),
    tool_id: str = Form("TOOL-01"),
    known_diameter_mm: float = Form(0.500),
    reference_px_length: Optional[float] = Form(None),
    reference_mm_length: Optional[float] = Form(None),
    voltage: float = Form(55.0),
    duty_cycle: float = Form(0.50),
    pulse_on: float = Form(50.0),
    electrolyte: float = Form(20.0),
    feed_rate: float = Form(10.0),
    machining_time: float = Form(25.0),
    canny_low: int = Form(40),
    canny_high: int = Form(120),
    edge_method: str = Form("canny"),
    threshold_mode: str = Form("otsu"),
    manual_threshold: int = Form(120),
    morphology_mode: str = Form("open_close"),
    morph_iterations: int = Form(1),
    crop_x: Optional[float] = Form(None),
    crop_y: Optional[float] = Form(None),
    crop_w: Optional[float] = Form(None),
    crop_h: Optional[float] = Form(None),
) -> Dict[str, Any]:
    """Analyze fresh-reference and used-tool micrographs, classify wear, and estimate RUL."""
    try:
        used_bytes = await used_file.read()
        fresh_bytes = await fresh_file.read() if fresh_file is not None else None
        crop_box = (
            (crop_x, crop_y, crop_w, crop_h)
            if None not in (crop_x, crop_y, crop_w, crop_h)
            else None
        )

        vision = analyze_tool_images(
            used_image_bytes=used_bytes,
            fresh_image_bytes=fresh_bytes,
            known_diameter_mm=known_diameter_mm,
            reference_px_length=reference_px_length,
            reference_mm_length=reference_mm_length,
            canny_low=canny_low,
            canny_high=canny_high,
            crop_box=crop_box,
            edge_method=edge_method,
            threshold_mode=threshold_mode,
            manual_threshold=manual_threshold,
            morphology_mode=morphology_mode,
            morph_iterations=morph_iterations,
        )

        passport = get_tool_passport(tool_id)
        wear_limit_mm = float(passport["wear_limit_mm"]) if passport else 0.250
        tool_history = passport["experiments"] if passport else []

        effective_wear = float(vision.get("effective_wear_mm", vision["tip_recession_mm"]))
        ai_out = model_instance.classify_and_predict(
            measured_wear_mm=effective_wear,
            voltage_v=voltage,
            electrolyte_wt_pct=electrolyte,
            duty_cycle=duty_cycle,
            feed_rate_um_s=feed_rate,
            machining_time_min=machining_time,
            pulse_on_us=pulse_on,
            wear_limit_mm=wear_limit_mm,
        )

        rul_out = model_instance.predict_rul(
            current_wear_mm=effective_wear,
            machining_duration_min=machining_time,
            voltage_v=voltage,
            duty_cycle=duty_cycle,
            pulse_on_us=pulse_on,
            electrolyte_wt_pct=electrolyte,
            feed_rate_um_s=feed_rate,
            wear_limit_mm=wear_limit_mm,
            tool_history=tool_history,
        )

        return {
            "success": True,
            "filename": used_file.filename,
            "vision": vision,
            "classification": ai_out,
            "rul": rul_out,
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Image analysis failed: {str(exc)}")


@app.post("/api/analyze")
async def analyze_legacy(
    file: UploadFile = File(...),
    voltage: float = Form(55.0),
    duty_cycle: float = Form(0.50),
    pulse_on: float = Form(50.0),
    electrolyte: float = Form(20.0),
    feed_rate: float = Form(10.0),
    machining_time: float = Form(25.0),
    canny_low: int = Form(40),
    canny_high: int = Form(120),
) -> Dict[str, Any]:
    """Backward-compatible single micrograph analysis endpoint."""
    content = await file.read()
    dip = process_micrograph_bytes(content, canny_low=canny_low, canny_high=canny_high)
    ai_out = model_instance.classify_and_predict(
        measured_wear_mm=dip["tip_recession_mm"],
        voltage_v=voltage,
        electrolyte_wt_pct=electrolyte,
        duty_cycle=duty_cycle,
        feed_rate_um_s=feed_rate,
        machining_time_min=machining_time,
        pulse_on_us=pulse_on,
    )
    return {"success": True, "filename": file.filename, "metrics": {**dip, **ai_out}}


class RulRequest(BaseModel):
    tool_id: Optional[str] = None
    current_wear_mm: float
    machining_duration_min: float
    voltage_v: float
    duty_cycle: float
    pulse_on_us: float
    electrolyte_wt_pct: float
    feed_rate_um_s: float
    initial_diameter_mm: float = 0.500
    wear_limit_mm: float = 0.250


@app.post("/api/predict-rul")
def predict_rul_endpoint(req: RulRequest) -> Dict[str, Any]:
    history = []
    if req.tool_id:
        passport = get_tool_passport(req.tool_id)
        if passport:
            history = passport.get("experiments", [])

    return model_instance.predict_rul(
        current_wear_mm=req.current_wear_mm,
        machining_duration_min=req.machining_duration_min,
        voltage_v=req.voltage_v,
        duty_cycle=req.duty_cycle,
        pulse_on_us=req.pulse_on_us,
        electrolyte_wt_pct=req.electrolyte_wt_pct,
        feed_rate_um_s=req.feed_rate_um_s,
        wear_limit_mm=req.wear_limit_mm,
        tool_history=history,
    )


# ==================== EXPERIMENT DATABASE ====================

class ExperimentPayload(BaseModel):
    experiment_id: str
    tool_id: str
    experiment_date: str
    fresh_image_data: Optional[str] = None
    used_image_data: Optional[str] = None
    overlay_image_data: Optional[str] = None
    machining_duration_min: float
    voltage_v: float
    duty_cycle: float
    pulse_on_us: float
    electrolyte_wt_pct: float
    feed_rate_um_s: float
    calibration_scale_mm_per_px: Optional[float] = None
    calibration_mode: str = "estimated"
    initial_diameter_mm: float = 0.500
    used_diameter_mm: float = 0.500
    diameter_reduction_mm: float = 0.0
    tip_recession_mm: float = 0.0
    corner_rounding_um: float = 14.0
    side_taper_deg: float = 0.5
    wear_volume_mm3: float = 0.0
    wear_percentage: float = 0.0
    roughness_ra_um: float = 1.0
    ai_classification: str = "Fresh"
    classification_confidence: Optional[float] = None
    predicted_wear_mm: Optional[float] = None
    rul_remaining_min: Optional[float] = None
    rul_percentage: Optional[float] = None
    rul_method: str = "indicative-baseline"
    maintenance_action: str = "Continue operation"
    maintenance_priority: str = "Low"
    maintenance_reason: str = ""
    characteristics: List[str] = []
    notes: str = ""
    is_sample: bool = False


@app.get("/api/experiments")
def api_list_experiments(
    include_samples: bool = Query(True),
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    tool_id: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
) -> Dict[str, Any]:
    items = list_experiments(
        include_samples=include_samples,
        search=search,
        category=category,
        tool_id=tool_id,
        date_from=date_from,
        date_to=date_to,
    )
    return {"experiments": items, "count": len(items)}


@app.post("/api/experiments")
def api_create_experiment(payload: ExperimentPayload) -> Dict[str, Any]:
    if get_experiment(payload.experiment_id):
        raise HTTPException(status_code=409, detail=f"Experiment ID '{payload.experiment_id}' already exists.")
    saved = save_experiment(payload.model_dump())
    return {"success": True, "experiment": saved}


@app.put("/api/experiments/{experiment_id}")
def api_update_experiment(experiment_id: str, updates: Dict[str, Any]) -> Dict[str, Any]:
    updated = update_experiment(experiment_id, updates)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Experiment '{experiment_id}' not found.")
    return {"success": True, "experiment": updated}


@app.delete("/api/experiments/{experiment_id}")
def api_delete_experiment(experiment_id: str) -> Dict[str, Any]:
    deleted = delete_experiment(experiment_id)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"Experiment '{experiment_id}' not found.")
    return {"success": True, "deleted_id": experiment_id}


# ==================== DIGITAL TOOL PASSPORT ====================

class ToolPayload(BaseModel):
    tool_id: str
    material: str = "Tungsten Carbide (WC-Co)"
    initial_diameter_mm: float = 0.500
    initial_length_mm: float = 25.0
    wear_limit_mm: float = 0.250
    fresh_image_data: Optional[str] = None
    notes: str = ""
    is_sample: bool = False


@app.get("/api/tools")
def api_list_tools(include_samples: bool = Query(True)) -> Dict[str, Any]:
    return {"tools": list_tools(include_samples=include_samples)}


@app.post("/api/tools")
def api_upsert_tool(payload: ToolPayload) -> Dict[str, Any]:
    tool = upsert_tool(payload.model_dump())
    return {"success": True, "tool": tool}


@app.get("/api/tools/{tool_id}")
def api_get_tool_passport(tool_id: str) -> Dict[str, Any]:
    passport = get_tool_passport(tool_id)
    if not passport:
        raise HTTPException(status_code=404, detail=f"Tool '{tool_id}' not found.")
    return {"tool": passport}


# ==================== ANALYTICS & MAINTENANCE ====================

@app.get("/api/maintenance-plan")
def api_maintenance_plan(include_samples: bool = Query(True)) -> Dict[str, Any]:
    tools = list_tools(include_samples=include_samples)
    plan = []
    for t in tools:
        latest = t.get("latest_experiment")
        if not latest:
            continue
        wear_limit = float(t.get("wear_limit_mm", 0.250))
        wear_mm = max(
            float(latest["tip_recession_mm"]),
            (float(latest.get("wear_percentage", 0.0)) / 100.0) * wear_limit,
        )
        rul_min = latest.get("rul_remaining_min")
        is_ind = latest.get("rul_method", "indicative-baseline") != "experimental-regression"
        rec = recommend_maintenance(
            latest["ai_classification"], wear_mm, rul_min, wear_limit, is_ind
        )
        plan.append(
            {
                "tool_id": t["tool_id"],
                "material": t["material"],
                "experiment_id": latest["experiment_id"],
                "experiment_date": latest["experiment_date"],
                "condition": latest["ai_classification"],
                "measured_wear_mm": wear_mm,
                "wear_percentage": latest["wear_percentage"],
                "rul_remaining_min": rul_min,
                "rul_percentage": latest.get("rul_percentage"),
                "is_indicative_rul": is_ind,
                "recommendation": rec["action"],
                "priority": rec["priority"],
                "reason": rec["reason"],
                "is_sample": t["is_sample"],
            }
        )
    priority_rank = {"Critical": 0, "High": 1, "Medium": 2, "Low": 3}
    plan.sort(key=lambda item: priority_rank.get(item["priority"], 9))
    return {"items": plan}


@app.get("/api/analytics/summary")
def api_analytics_summary(include_samples: bool = Query(True)) -> Dict[str, Any]:
    exps = list_experiments(include_samples=include_samples)
    tools = list_tools(include_samples=include_samples)

    total_exps = len(exps)
    total_tools = len(tools)
    avg_wear = (
        round(
            sum(
                max(float(e["tip_recession_mm"]), (float(e.get("wear_percentage", 0.0)) / 100.0) * 0.250)
                for e in exps
            )
            / total_exps,
            4,
        )
        if total_exps
        else 0.0
    )

    rul_vals = [float(e["rul_percentage"]) for e in exps if e.get("rul_percentage") is not None]
    avg_rul = round(sum(rul_vals) / len(rul_vals), 1) if rul_vals else None

    dist = {"Fresh": 0, "Normal Wear": 0, "Moderate Wear": 0, "Critical Wear": 0}
    for e in exps:
        cat = e.get("ai_classification", "Normal Wear")
        if cat in dist:
            dist[cat] += 1

    return {
        "total_experiments": total_exps,
        "total_tools": total_tools,
        "average_wear_mm": avg_wear,
        "average_rul_pct": avg_rul,
        "distribution": dist,
        "normal_count": dist["Fresh"] + dist["Normal Wear"],
        "inspection_count": dist["Moderate Wear"],
        "critical_count": dist["Critical Wear"],
        "includes_sample_data": any(e.get("is_sample") for e in exps),
    }


# ==================== ML TRAINING & BENCHMARKS ====================

@app.post("/api/ml/train-prototype")
def api_train_prototype() -> Dict[str, Any]:
    try:
        status = model_instance.train_prototype_from_csv()
        return {"success": True, "model_status": status}
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prototype training failed: {str(exc)}")


@app.post("/api/ml/train-experiments")
def api_train_experiments() -> Dict[str, Any]:
    exps = list_experiments(include_samples=False)
    try:
        status = model_instance.train_on_experiments(exps)
        return {"success": True, "model_status": status}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/ml/reset")
def api_reset_model() -> Dict[str, Any]:
    model_instance.reset()
    return {"success": True, "model_status": model_instance.get_status()}


# ==================== PDF REPORT EXPORT ====================

@app.post("/api/reports/pdf")
def api_export_pdf(payload: Dict[str, Any]) -> Response:
    try:
        pdf_bytes = generate_experiment_pdf_bytes(payload)
        filename = f"ECDM_Report_{payload.get('experiment_id', 'LAB')}.pdf".replace(" ", "_")
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {str(exc)}")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
