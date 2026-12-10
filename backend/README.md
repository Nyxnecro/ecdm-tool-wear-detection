# ECDM//PULSE Backend API

FastAPI backend providing OpenCV dual-image electrode metrology, XGBoost / Random Forest wear modeling, transparent Remaining Useful Life (RUL) estimation, SQLite persistence, and PDF report generation for ECDM post-experiment analysis.

---

## Architecture

- **`main.py`**: FastAPI application, CORS middleware, startup SQLite initialization, and REST endpoints.
- **`database.py`**: SQLite persistence (`ecdm_experiments.db`) managing `tools` (Digital Tool Passports) and `experiments` tables.
- **`image_processor.py`**: Dual-image Fresh vs. Used boundary segmentation, ROI cropping, reference calibration, dimensional measurement, and base64 overlay generation.
- **`model.py`**: Wear classification (`Fresh`, `Normal Wear`, `Moderate Wear`, `Critical Wear`), optional XGBoost / Random Forest training on `ecdm_filtered.csv` or real saved experiments, and RUL / maintenance estimation.
- **`report_pdf.py`**: `fpdf2` A4 PDF report generator with embedded images, measurement tables, wear progression plot, and recommendations.
- **`test_api.py`**: Automated `TestClient` suite verifying CRUD, OpenCV image analysis, prototype training, RUL prediction, and PDF output.

---

## Local Setup & Testing

```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

Run verification tests:
```powershell
python test_api.py
```

- **Swagger UI**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Status Check**: [http://localhost:8000/api/status](http://localhost:8000/api/status)

---

## REST Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/status` | Backend status, ML training mode/metrics, and SQLite record counts |
| `POST` | `/api/analyze-images` | Dual-image Fresh vs. Used OpenCV analysis, calibration, classification & RUL |
| `POST` | `/api/predict-rul` | RUL calculation using tool history (`>= 3` runs) or indicative baseline |
| `GET` | `/api/experiments` | List experiments with search, category, tool, and date filters |
| `POST` | `/api/experiments` | Save a new experiment record (auto-registers Tool Passport if needed) |
| `PUT` | `/api/experiments/{id}` | Edit an existing experiment record |
| `DELETE` | `/api/experiments/{id}` | Delete an experiment record |
| `GET` | `/api/tools` | List all Digital Tool Passports with latest experiment summary |
| `POST` | `/api/tools` | Create or update a Digital Tool Passport |
| `GET` | `/api/tools/{tool_id}` | Retrieve complete lifecycle history for a Tool ID |
| `GET` | `/api/maintenance-plan` | Prioritized maintenance queue across all tracked tools |
| `GET` | `/api/analytics/summary` | Dashboard KPIs and wear condition distribution |
| `POST` | `/api/ml/train-prototype` | Train prototype XGBoost/RF models on `ecdm_filtered.csv` (80/20 split) |
| `POST` | `/api/ml/train-experiments` | Train models on real saved SQLite experiments (`>= 5` required) |
| `POST` | `/api/ml/reset` | Reset ML models to untrained baseline |
| `POST` | `/api/reports/pdf` | Generate downloadable A4 PDF engineering report |

---

## Cloud Deployment (Render)

A root-level `render.yaml` Blueprint is included in the repository:
- **Root Directory**: `backend`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Python Version**: `3.11.9`

After deploying to Render, set `VITE_BACKEND_URL` in your Vercel Project Environment Variables to your Render HTTPS URL and redeploy the frontend.
