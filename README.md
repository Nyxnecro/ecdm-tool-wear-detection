# ⚡ Sub-Micron Tool Wear Detection & RUL Prediction in ECDM

[![React](https://img.shields.io/badge/React-18.3-61dafb.svg?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646cff.svg?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38bdf8.svg?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Model R²](https://img.shields.io/badge/Model_Fit_(R²)-0.935-success.svg)](#machine-learning-performance)
[![RMSE](https://img.shields.io/badge/Wear_Error_(RMSE)-0.0179_mm-blue.svg)](#machine-learning-performance)

An engineering research platform for in-situ optical **tool wear detection**, edge profile metrology, and **Remaining Useful Life (RUL)** prediction in **Electrochemical Discharge Machining (ECDM)**.

Developed as a Final Year Engineering Student Project (Department of Mechanical Engineering).

---

## 📌 Project Overview

**Electrochemical Discharge Machining (ECDM)** is a hybrid non-traditional machining process used to fabricate micro-holes, channels, and micro-structures on non-conductive, brittle materials like borosilicate glass, quartz, and engineering ceramics. 

During high-voltage micro-spark discharges across the dielectric gas film:
- The cylindrical micro-electrode undergoes severe **thermal ablation**, **corner rounding**, and **tip recession**.
- Unmonitored tool degradation causes micro-hole taper error, overcut, and catastrophic tool failure.

This project delivers an automated computer-vision and machine-learning solution to:
1. Detect and segment micro-electrode boundaries from optical micrographs.
2. Measure sub-micron dimensional wear parameters ($\Delta L$, $r_c$, $\theta$, $\Delta V$).
3. Accurately predict tool wear and Remaining Useful Life (RUL %) across experimental parameters.
4. Auto-generate comprehensive laboratory inspection reports with **Excel (.xlsx)**, **Word (.doc)**, and **PDF** exports.

---

## ✨ Key Features

### 1. Computer Vision Tool Wear Detection Overlay
- **Nominal CAD Reference Baseline**: Shows the original, unworn cylindrical electrode boundary ($\varnothing 500\,\mu\text{m}$).
- **Detected Worn Edge Contour**: Sub-pixel edge tracking highlighting tip recession, flank taper, and corner ablation.
- **Detected Wear Deficit Mask**: Translucent hatched overlay indicating the exact region where electrode material was stripped by spark discharges.
- **On-Canvas HUD Callouts**: Real-time dimension arrows for Tip Loss ($\Delta L$), Corner Curvature ($r_c$), and Taper Angle ($\theta$).

### 2. Multi-Stage Digital Image Processing (DIP)
- **Canny / Sobel Gradient Spatial Filtering**: Edge density extraction with adaptive sensitivity slider.
- **Morphology Operations**: In-browser Dilation (+2px), Erosion (-2px), and Binary threshold segmentation.
- **Thermal Jet Surface Roughness Colormap**: Heatmap visualization of local micro-spark crater variance ($R_a$ index).

### 3. Sub-Micron Wear Metrology Suite
- **Tip Recession Loss ($\Delta L$)**: Linear tool shortening compared to tolerance limit ($0.250\,\text{mm}$).
- **Corner Rounding Radius ($r_c$)**: Quantifies degradation of sharp $90^\circ$ corners due to electric field concentration.
- **Flank Taper Wear Angle ($\theta$)**: Measures conical tool tapering caused by secondary discharges.
- **Ablated Volume Deficit ($\Delta V$)**: Volumetric metal loss estimate ($\text{mm}^3$).
- **Spark Pitting Density**: Surface crater defect count ($\text{pits/mm}^2$).
- **Degradation Regime Spectrum**: Dynamic position marker across *Fresh $\to$ Normal $\to$ Accelerated $\to$ Critical* wear regimes.

### 4. Machine Learning Predictive Engine
- **Trained Models**: Evaluated and benchmarked **XGBoost Regressor**, **Random Forest**, and **Artificial Neural Networks (ANN)**.
- **Predictive Metrics**: Fused model achieves **$R^2 = 0.935$** and an **$\text{RMSE} = 0.0179\,\text{mm}$**.
- **Process Parameter Controls**: Interactive simulator for Voltage ($40 - 65\,\text{V}$), Duty Cycle ($30 - 60\%$), Pulse-On Time ($20 - 70\,\mu\text{s}$), Electrolyte Concentration, Feed Rate, and Machining Time.

### 5. Automated Student Laboratory Report Generator
- **Live Reactive Document**: Automatically updates when any micrograph is uploaded or parameters change.
- **Strict A4 Print Isolation**: Only the formatted laboratory document sheet prints (all navigation, hero, controls, and footer are excluded).
- **Multi-Format Exports**:
  - 📊 **Excel (`.xlsx`)**: Comprehensive workbook with Specimen Details, Machine Parameters, and ML Metrics.
  - 📝 **Word (`.doc`)**: Formatted document with embedded micrograph, metrology tables, and faculty evaluation stamp.
  - 🖨️ **Print / PDF**: High-contrast A4 print sheet with student metadata and signatures.

---

## 🛠️ Tech Stack

- **Framework**: [React 18](https://react.dev/) + [Vite 6](https://vitejs.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/) (Strict typing)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/) + [GSAP](https://greensock.com/gsap/)
- **Data & Excel Processing**: [SheetJS (xlsx)](https://docs.sheetjs.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Computer Vision**: HTML5 Canvas API (In-browser spatial convolution & gradient analysis)

---

## 🚀 Quick Start (Local Setup)

The system features a **decoupled architecture** for maximum stability:
- **Frontend**: High-speed React + TypeScript Single Page App (can run standalone anywhere or on Vercel).
- **Backend**: Isolated Python FastAPI microservice with OpenCV and Scikit-Learn / XGBoost regressor.

### 1. Run Frontend (React + Vite)
```bash
# In repository root:
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 2. Run Backend (Optional / Recommended for Heavy Dataset Training)
```powershell
# In backend folder:
cd backend
.\run.bat
```
Or manually:
```bash
cd backend
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```
- **API Status**: [http://localhost:8000/api/status](http://localhost:8000/api/status)
- **Interactive Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

*Note: If the Python backend is not running, the frontend automatically functions in **Standalone Mode** using its built-in HTML5 Canvas DIP engine and client ML models with zero downtime.*

---

## 📂 Project Directory Structure

```text
ecdm-tool-wear-detection/
├── backend/                         # Decoupled Python ML & Metrology Microservice
│   ├── main.py                      # FastAPI REST Endpoints (CORS enabled)
│   ├── model.py                     # ECDMToolWearModel (Gradient Boosting Regressor)
│   ├── image_processor.py           # OpenCV DIP algorithms (tip loss, corner rounding)
│   ├── requirements.txt             # Python dependencies
│   ├── run.bat                      # 1-Click Windows execution script
│   └── README.md                    # Backend documentation & cloud deployment guide
├── public/
│   ├── images/                      # Reference electrode micrographs (Fresh, Normal, Critical)
│   └── plots/                       # ML validation plots (Confusion matrices, Feature importance, R²)
├── src/
│   ├── components/
│   │   ├── Header.tsx               # Navigation bar & status indicators
│   │   ├── Hero.tsx                 # Academic hero with CardSwap integration
│   │   ├── LiveInspectionConsole.tsx # CV tool wear detection, DIP & parameter simulator
│   │   ├── ReportMaker.tsx          # Laboratory report preview, Excel, Word & PDF export
│   │   ├── ToolWearAnalytics.tsx    # Time-based wear progression curves & correlation
│   │   ├── BentoGrid.tsx            # Wear stage matrix & clustering analysis
│   │   ├── MetricsGrid.tsx          # Validated model metrics (R², RMSE, Accuracy)
│   │   └── Footer.tsx               # Project documentation & citations
│   ├── services/
│   │   └── api.ts                   # Decoupled Metrology API client with auto-fallback
│   ├── types/
│   │   └── analysis.ts              # Shared reactive analysis data interface
│   ├── App.tsx                      # Root application & state coordination
│   ├── main.tsx                     # Application entry point
│   └── index.css                    # Global design tokens & print isolation rules
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## 🔬 Experimental Research Parameters

| Parameter | Symbol | Research Range | Unit |
|---|---|---|---|
| Discharge Voltage | $V$ | $40 - 65$ | $\text{V}$ |
| Duty Cycle | $\eta$ | $30 - 60$ | $\%$ |
| Pulse-On Time | $T_{on}$ | $20 - 70$ | $\mu\text{s}$ |
| Electrolyte (NaOH) | $C$ | $15 - 25$ | $\text{wt}\%$ |
| Tool Feed Rate | $v_f$ | $5 - 15$ | $\mu\text{m/s}$ |
| Electrode Diameter | $\varnothing$ | $500$ | $\mu\text{m}$ |

---

## 👨‍🎓 Author & Acknowledgments

- **Student Researcher**: [Nyxnecro](https://github.com/Nyxnecro)
- **Academic Focus**: Micro-Machining, Electrochemical Discharge Machining (ECDM), Computer Vision Metrology, Predictive Maintenance.
- **Institution**: Department of Mechanical Engineering (Final Year Project).
