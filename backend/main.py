"""
main.py — FastAPI Metrology & Wear Prediction Backend for ECDM Research
High-performance REST API decoupled from frontend for 100% stability.
"""

from typing import List, Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from model import model_instance
from image_processor import process_micrograph_bytes

app = FastAPI(
    title="ECDM Tool Wear Metrology API",
    description="High-precision sub-micron tool wear prediction & DIP engine for Electrochemical Discharge Machining.",
    version="1.0.0"
)

# Enable CORS for all frontend origins (Vite dev server, Vercel, localhost)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def read_root():
    return {
        "service": "ECDM Tool Wear Prediction API",
        "status": "online",
        "endpoints": {
            "status": "/api/status",
            "analyze": "POST /api/analyze",
            "train": "POST /api/train",
            "reset": "POST /api/reset"
        }
    }


@app.get("/api/status")
def get_status():
    """Returns live backend and ML model training telemetry."""
    return {
        "status": "online",
        "engine": "Python FastAPI + OpenCV + Scikit-Learn / XGBoost",
        "model": model_instance.get_status()
    }


@app.post("/api/analyze")
async def analyze_micrograph(
    file: UploadFile = File(...),
    voltage: float = Form(55.0),
    duty_cycle: float = Form(0.50),
    pulse_on: float = Form(50.0),
    electrolyte: float = Form(20.0),
    feed_rate: float = Form(10.0),
    machining_time: float = Form(25.0),
    canny_low: int = Form(40),
    canny_high: int = Form(120),
):
    """
    Process an uploaded tool micrograph with OpenCV and predict wear metrics.
    """
    try:
        content = await file.read()
        dip_results = process_micrograph_bytes(content, canny_low=canny_low, canny_high=canny_high)

        # Feature vector for ML regressor
        feature_vector = [
            voltage,
            duty_cycle,
            pulse_on,
            electrolyte,
            feed_rate,
            machining_time,
            dip_results["edge_density"],
            dip_results["roughness_ra"],
            dip_results["area_loss_pct"],
            dip_results["solidity"],
            dip_results["tip_recession_mm"] * 1000.0,
            dip_results["corner_rounding_um"]
        ]

        predictions = model_instance.predict(feature_vector)

        return {
            "success": True,
            "filename": file.filename,
            "metrics": {
                **dip_results,
                **predictions
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image processing failed: {str(e)}")


@app.post("/api/train")
async def train_on_micrographs(
    files: List[UploadFile] = File(...),
    voltage: float = Form(55.0),
    duty_cycle: float = Form(0.50),
    pulse_on: float = Form(50.0),
    electrolyte: float = Form(20.0),
    feed_rate: float = Form(10.0),
    machining_time: float = Form(25.0),
):
    """
    Train / calibrate the wear regression model on one or more experimental laboratory micrographs.
    """
    if not files:
        raise HTTPException(status_code=400, detail="No micrograph files provided.")

    features_list = []
    for f in files:
        try:
            content = await f.read()
            dip = process_micrograph_bytes(content)
            feat = [
                voltage,
                duty_cycle,
                pulse_on,
                electrolyte,
                feed_rate,
                machining_time,
                dip["edge_density"],
                dip["roughness_ra"],
                dip["area_loss_pct"],
                dip["solidity"],
                dip["tip_recession_mm"] * 1000.0,
                dip["corner_rounding_um"]
            ]
            features_list.append(feat)
        except Exception as e:
            continue

    if not features_list:
        raise HTTPException(status_code=400, detail="Could not process any of the uploaded images.")

    updated_status = model_instance.train_on_features(features_list)

    return {
        "success": True,
        "ingested_count": len(features_list),
        "model_status": updated_status
    }


class SimulateBatchRequest(BaseModel):
    count: int = 5
    voltage: float = 55.0
    duty_cycle: float = 0.50
    pulse_on: float = 50.0
    electrolyte: float = 20.0
    feed_rate: float = 10.0
    machining_time: float = 25.0


@app.post("/api/train_simulated")
def train_simulated(req: SimulateBatchRequest):
    """
    Simulate batch training with N laboratory specimen features for instant presentation.
    """
    import random
    features_list = []
    for i in range(req.count):
        wear_factor = (i + 1) / max(1, req.count)
        area_loss = 4.0 + wear_factor * 18.0 + random.uniform(-1.0, 1.0)
        ra = 1.2 + wear_factor * 2.8 + random.uniform(-0.2, 0.2)
        density = 10.0 + wear_factor * 15.0 + random.uniform(-1.5, 1.5)
        tip_recession = 0.02 + wear_factor * 0.18

        feat = [
            req.voltage,
            req.duty_cycle,
            req.pulse_on,
            req.electrolyte,
            req.feed_rate,
            req.machining_time,
            density,
            ra,
            area_loss,
            1.0 - (area_loss / 100.0),
            tip_recession * 1000.0,
            tip_recession * 420.0
        ]
        features_list.append(feat)

    updated_status = model_instance.train_on_features(features_list)
    return {
        "success": True,
        "simulated_count": req.count,
        "model_status": updated_status
    }


@app.post("/api/reset")
def reset_model():
    """Reset model to raw untrained baseline state."""
    model_instance.reset()
    return {
        "success": True,
        "message": "Model reset to raw untrained baseline state (0 images trained).",
        "model_status": model_instance.get_status()
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
