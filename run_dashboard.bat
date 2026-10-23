@echo off
echo =====================================================================
echo  SLM Prompt Optimizer ^& LLM Evaluation Hub
echo  Dual-Stage TOON + Fine-Tuned SLMs -> Ollama / LM Studio Evaluation
echo =====================================================================
echo.

set PORT=8000
set HOST=127.0.0.1

echo [1/2] Checking Python Virtual Environment (py12)...
if not exist "py12\Scripts\python.exe" (
    echo [ERROR] Virtual environment py12\Scripts\python.exe not found!
    pause
    exit /b 1
)

echo [2/2] Launching FastAPI Web Server on http://%HOST%:%PORT% ...
start http://%HOST%:%PORT%

py12\Scripts\python.exe -m uvicorn main:app --host %HOST% --port %PORT%
pause
