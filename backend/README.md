# ECDM Tool Wear Metrology Backend

High-precision Python backend providing Digital Image Processing (DIP via OpenCV) and Machine Learning regression (Scikit-Learn Gradient Boosting & XGBoost) for Electrochemical Discharge Machining (ECDM) electrode wear modeling.

---

## Architecture Overview

```
dark-tech-landing/
├── src/                 # React + TypeScript Frontend (Deployed on Vercel)
│   ├── components/      # Standby Canvases, Live Metrology HUD, Report Maker
│   └── services/api.ts  # Hybrid API Client (auto-detects backend or standalone)
└── backend/             # Python Metrology Service (Decoupled & Independent)
    ├── main.py          # FastAPI REST Endpoints & CORS Middleware
    ├── model.py         # ECDMToolWearModel (Untrained baseline & Training engine)
    ├── image_processor.py # OpenCV Edge Extraction, Tip Recession & Roughness
    ├── requirements.txt # Python dependencies
    └── run.bat          # 1-Click Windows execution script
```

---

## Quick Start (Local Development)

### Windows (One-Click)
Double click `run.bat` or run in PowerShell:
```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

Once running:
- **API Documentation (Swagger UI)**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **API Status**: [http://localhost:8000/api/status](http://localhost:8000/api/status)

---

## REST Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/status` | Returns backend health, model state ($R^2$, RMSE, accuracy), and dataset size |
| `POST` | `/api/analyze` | Ingests micrograph image + machine parameters, runs OpenCV DIP + ML wear inference |
| `POST` | `/api/train` | Ingests batch of experimental micrographs, fits gradient boosted regressor, updates weights |
| `POST` | `/api/train_simulated` | Rapidly simulates batch ingestion of $N$ specimens for defense demonstrations |
| `POST` | `/api/reset` | Resets model to raw untrained baseline ($0$ images trained) |

---

## Free Cloud Deployment (Render / Railway / HuggingFace)

1. Push your repository to GitHub.
2. On [Render.com](https://render.com), click **New Web Service** and connect your GitHub repo.
3. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Copy your Render backend URL (e.g. `https://ecdm-backend.onrender.com`) and paste it into the Frontend's Backend URL setting!
