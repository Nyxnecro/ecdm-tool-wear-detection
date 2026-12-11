# ECDM//PULSE — Post-Experiment Tool Wear Assessment & Predictive Maintenance

[![React](https://img.shields.io/badge/React-18.3-61dafb.svg?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646cff.svg?logo=vite&logoColor=white)](https://vitejs.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python_3.11-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38bdf8.svg?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

**ECDM//PULSE** is a full-stack engineering research platform for **post-experiment tool wear measurement, AI wear classification, Remaining Useful Life (RUL) estimation, Digital Tool Passports, and laboratory reporting** in **Electrochemical Discharge Machining (ECDM)**.

Developed as a Final Year Mechanical Engineering Project.

---

## Project Scope & Workflow

This platform is designed strictly for **post-experiment assessment and predictive maintenance** (not continuous live machine monitoring or hardware control):

1. Perform ECDM machining experiments and collect fresh and used electrode micrographs.
2. Record experimental machining parameters (duration, voltage, duty cycle, pulse-on time, electrolyte concentration, and feed rate).
3. Upload fresh reference and used tool images (`PNG`, `JPG`, `JPEG`, `TIFF`) and run calibrated or estimated computer-vision wear inspection.
4. Classify electrode condition (`Fresh`, `Normal Wear`, `Moderate Wear`, `Critical Wear`), inspect wear overlays, and compare with prior experiments.
5. Estimate Remaining Useful Life (RUL) and receive explainable predictive maintenance actions.
6. Persist experiments and tool lifecycles in SQLite (`backend/ecdm_experiments.db`), explore analytics charts, and export **PDF**, **Excel (`.xlsx`)**, and **Word (`.doc`)** lab reports.

---

## Core Modules

| Tab / Module | Capabilities |
|---|---|
| **1. Dashboard** | Live summary KPIs (experiments, tools analysed, average wear, health breakdown, average RUL), wear progression chart, condition distribution, maintenance alerts, and recent records. |
| **2. Analyze (Image Analysis & AI)** | Side-by-side Fresh vs. Used image upload, zoom (`1.0x–3.0x`), ROI crop, 2-point pixel calibration, OpenCV/Canvas image processing pipeline (**Canny**, **Sobel** edge detection, **Otsu / Manual / Adaptive thresholding**, **Erosion / Dilation / Open+Close** morphology), 4-stage processing viewer & wear-region overlay, calibrated vs. estimated dimensional table, AI classification, and experiment saving. |
| **3. RUL & Plan** | Dedicated RUL calculator (experimental regression when `>= 3` runs exist for a tool, otherwise explicitly labelled indicative baseline) + prioritized Predictive Maintenance Planner. |
| **4. Records (Experiment DB & Passports)** | Full CRUD experiment database (search by ID, filter by category/date, edit, delete with confirmation, side-by-side comparison) and **Digital Tool Passports** tracking complete tool lifecycles. |
| **5. Analytics & ML** | Six interactive charts (Wear vs. Time, Wear % vs. Duration, Voltage vs. Wear, Experiment Comparison, Condition Distribution, Actual vs. Predicted) with CSV export + XGBoost & Random Forest training controls. |
| **6. Reports** | Submission-ready A4 report builder with embedded Fresh/Used/Overlay images, parameter & wear tables, RUL chart, maintenance recommendation, and 1-click **PDF**, **Excel (`.xlsx`)**, **Word (`.doc`)**, and **Print** exports. |

---

## Measurement & Model Transparency

- **Calibrated vs. Estimated Scale**: Measurements computed against a Fresh reference shaft or 2-point pixel reference are tagged **`CALIBRATED`**; uncalibrated images are explicitly tagged **`ESTIMATED`**.
- **No Fabricated Confidence or Accuracy**: When models are untrained, rule-based wear thresholds classify tools without claiming fake ML confidence scores. Prototype tabular training (`backend/ecdm_filtered.csv`) and real-experiment training (`>= 5` saved runs) compute genuine holdout split metrics (`R²`, `RMSE`, classification accuracy) at runtime.
- **Indicative RUL**: Until at least 3 sequential real experimental runs exist for a Tool ID, RUL outputs are clearly flagged as an **Indicative Baseline Estimate**.

---

## Directory Structure

```text
ecdm-tool-wear-detection/
├── backend/
│   ├── main.py                # FastAPI REST API + CORS + startup DB initialization
│   ├── database.py            # SQLite persistence (tools & experiments tables)
│   ├── image_processor.py     # OpenCV dual-image Fresh vs. Used metrology & overlays
│   ├── model.py               # XGBoost / Random Forest classification, regression & RUL
│   ├── report_pdf.py          # fpdf2 engineering PDF generator
│   ├── ecdm_filtered.csv      # Optional tabular reference dataset for prototype benchmarking
│   ├── test_api.py            # End-to-end FastAPI TestClient verification suite
│   ├── requirements.txt       # Python dependencies
│   ├── run.bat                # Windows backend launcher
│   └── README.md              # Backend API & cloud deployment guide
├── public/
│   ├── images/                # Reference electrode micrographs
│   └── plots/                 # Static analysis plot assets
├── src/
│   ├── components/
│   │   ├── Header.tsx
│   │   ├── Footer.tsx
│   │   ├── ReportMaker.tsx
│   │   ├── analytics/AnalyticsTab.tsx
│   │   ├── dashboard/DashboardTab.tsx
│   │   ├── database/ExperimentsAndToolsTab.tsx
│   │   ├── inspection/ImageAnalysisWorkspace.tsx
│   │   └── rul/RulAndMaintenanceTab.tsx
│   ├── services/api.ts        # Typed FastAPI client + browser Local Mode fallback
│   ├── types/analysis.ts      # Unified TypeScript domain models
│   ├── utils/
│   │   ├── dipEngine.ts       # Browser Canvas dual-image metrology fallback
│   │   ├── reportExport.ts    # Excel (.xlsx) & Word (.doc) export builders
│   │   └── wearPhysics.ts     # Classification, baseline RUL & maintenance helpers
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── render.yaml                # Render Blueprint for one-click FastAPI deployment
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## Local Development Setup

### 1. Start the Backend (FastAPI + SQLite + OpenCV + XGBoost)
```bash
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\activate
# macOS / Linux:
source venv/bin/activate

pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```
- API Status: [http://localhost:8000/api/status](http://localhost:8000/api/status)
- Swagger Docs: [http://localhost:8000/docs](http://localhost:8000/docs)
- Run verification tests: `python backend/test_api.py`

### 2. Start the Frontend (React + Vite)
```bash
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173).

*Note: If the FastAPI backend is offline, the frontend automatically falls back to **Local Mode** using browser `localStorage` and HTML5 Canvas processing.*

---

## Cloud Deployment (Vercel Frontend + Render Backend)

1. **Deploy Backend on Render**:
   - In [Render](https://dashboard.render.com/), click **New + → Blueprint** (or **Web Service**) and connect this repository.
   - `render.yaml` automatically configures `rootDir: backend`, `pip install -r requirements.txt`, `uvicorn main:app --host 0.0.0.0 --port $PORT`, and Python `3.11.9`.
2. **Connect Vercel Frontend**:
   - In your Vercel Project → **Settings → Environment Variables**, add:
     - `VITE_BACKEND_URL` = `https://<your-render-service>.onrender.com` *(no trailing slash)*
   - Redeploy in Vercel so the frontend connects to the live FastAPI backend (`API Connected`).

---

## Author

- **Repository**: [Nyxnecro/ecdm-tool-wear-detection](https://github.com/Nyxnecro/ecdm-tool-wear-detection)
- **Discipline**: Department of Mechanical Engineering — ECDM Micro-Machining & Predictive Maintenance
