# PowerShell launcher for SLM Prompt Optimizer & LLM Evaluation Hub
$hostAddr = "127.0.0.1"
$port = 8000

Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host " SLM Prompt Optimizer & LLM Evaluation Hub" -ForegroundColor Yellow
Write-Host " Dual-Stage TOON + Fine-Tuned SLMs -> Ollama / LM Studio Evaluation" -ForegroundColor White
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path ".\py12\Scripts\python.exe")) {
    Write-Host "[ERROR] py12 virtual environment not found!" -ForegroundColor Red
    exit 1
}

Write-Host "Opening Web UI in your default browser at http://${hostAddr}:${port} ..." -ForegroundColor Green
Start-Process "http://${hostAddr}:${port}"

Write-Host "Starting Uvicorn Server..." -ForegroundColor Cyan
& ".\py12\Scripts\python.exe" -m uvicorn main:app --host $hostAddr --port $port
