"""
test_api.py — Verification suite for ECDM//PULSE FastAPI endpoints, SQLite DB, OpenCV metrology, and PDF export.
"""

import os
from fastapi.testclient import TestClient
import database
import main


def run_checks() -> None:
    with TestClient(main.app) as client:
        # 1. Status
        res = client.get("/api/status")
        assert res.status_code == 200
        assert res.json()["status"] == "online"

        # 2. Analytics Summary & Maintenance Plan
        assert client.get("/api/analytics/summary").status_code == 200
        assert client.get("/api/maintenance-plan").status_code == 200

        # 3. Experiment CRUD + Digital Tool Passport
        exp_payload = {
            "experiment_id": "TEST-EXP-999",
            "tool_id": "TEST-TOOL-999",
            "experiment_date": "2026-12-10",
            "machining_duration_min": 15.0,
            "voltage_v": 55.0,
            "duty_cycle": 0.5,
            "pulse_on_us": 50.0,
            "electrolyte_wt_pct": 20.0,
            "feed_rate_um_s": 10.0,
            "calibration_mode": "calibrated",
            "initial_diameter_mm": 0.5,
            "used_diameter_mm": 0.47,
            "diameter_reduction_mm": 0.03,
            "tip_recession_mm": 0.08,
            "corner_rounding_um": 35.0,
            "side_taper_deg": 1.5,
            "wear_volume_mm3": 0.012,
            "wear_percentage": 32.0,
            "roughness_ra_um": 1.8,
            "ai_classification": "Normal Wear",
            "rul_method": "indicative-baseline",
            "maintenance_action": "Continue operation",
            "maintenance_priority": "Low",
            "maintenance_reason": "Within limit",
            "characteristics": ["Mild corner rounding"],
            "notes": "Test record",
            "is_sample": False,
        }
        r_create = client.post("/api/experiments", json=exp_payload)
        assert r_create.status_code == 200, r_create.text

        r_update = client.put("/api/experiments/TEST-EXP-999", json={"notes": "Updated note"})
        assert r_update.status_code == 200
        assert r_update.json()["experiment"]["notes"] == "Updated note"

        r_passport = client.get("/api/tools/TEST-TOOL-999")
        assert r_passport.status_code == 200
        assert r_passport.json()["tool"]["total_experiments"] == 1

        # 4. RUL Predictor
        r_rul = client.post(
            "/api/predict-rul",
            json={
                "tool_id": "TEST-TOOL-999",
                "current_wear_mm": 0.08,
                "machining_duration_min": 15.0,
                "voltage_v": 55.0,
                "duty_cycle": 0.5,
                "pulse_on_us": 50.0,
                "electrolyte_wt_pct": 20.0,
                "feed_rate_um_s": 10.0,
            },
        )
        assert r_rul.status_code == 200
        assert r_rul.json()["is_indicative"] is True

        # 5. Dual-image OpenCV analysis (using sample PNGs)
        repo_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        fresh_path = os.path.join(repo_root, "public", "images", "fresh_tool_electrode.png")
        used_path = os.path.join(repo_root, "public", "images", "normal_wear_electrode.png")
        with open(fresh_path, "rb") as f1, open(used_path, "rb") as f2:
            r_img = client.post(
                "/api/analyze-images",
                files={
                    "fresh_file": ("fresh.png", f1, "image/png"),
                    "used_file": ("used.png", f2, "image/png"),
                },
                data={
                    "tool_id": "TEST-TOOL-999",
                    "known_diameter_mm": "0.5",
                    "edge_method": "sobel",
                    "threshold_mode": "manual",
                    "manual_threshold": "125",
                    "morphology_mode": "erosion",
                    "morph_iterations": "2",
                },
            )
        assert r_img.status_code == 200, r_img.text
        img_data = r_img.json()
        assert img_data["vision"]["calibration_mode"] == "calibrated"
        assert img_data["vision"]["wear_overlay_b64"].startswith("data:image/png;base64,")
        assert img_data["vision"]["canny_b64"].startswith("data:image/png;base64,")
        assert img_data["vision"]["sobel_b64"].startswith("data:image/png;base64,")
        assert img_data["vision"]["threshold_b64"].startswith("data:image/png;base64,")
        assert "SOBEL" in img_data["vision"]["processing_summary"]

        # 6. Prototype CSV training + PDF Export
        r_proto = client.post("/api/ml/train-prototype")
        assert r_proto.status_code == 200
        assert r_proto.json()["model_status"]["training_mode"] == "prototype-csv"

        r_pdf = client.post(
            "/api/reports/pdf",
            json={
                "report_id": "TEST-RPT",
                "tool_id": "TEST-TOOL-999",
                "experiment_id": "TEST-EXP-999",
                "ai_classification": "Normal Wear",
                "wear_progression": r_rul.json()["wear_progression"],
            },
        )
        assert r_pdf.status_code == 200
        assert r_pdf.content.startswith(b"%PDF")

        # 7. Cleanup test experiment and test tool
        assert client.delete("/api/experiments/TEST-EXP-999").status_code == 200
        with database.get_connection() as conn:
            conn.execute("DELETE FROM tools WHERE tool_id = ?", ("TEST-TOOL-999",))

    print("ALL BACKEND TESTS PASSED")


if __name__ == "__main__":
    run_checks()
