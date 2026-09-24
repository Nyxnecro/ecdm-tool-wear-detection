@echo off
echo ========================================================
echo   ECDM Tool Wear Metrology Backend (FastAPI + OpenCV)
echo ========================================================
cd /d "%~dp0"

if not exist venv (
    echo [INFO] Creating Python virtual environment...
    python -m venv venv
)

call venv\Scripts\activate.bat
echo [INFO] Installing / verifying dependencies...
pip install -r requirements.txt

echo.
echo [INFO] Starting FastAPI server on http://localhost:8000
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
pause
