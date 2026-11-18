@echo off
title DocuMind Enterprise - Sistema Completo
echo ======================================================
echo    DocuMind Enterprise — Sistema Completo (Semana 2)
echo ======================================================
echo.

echo [1/3] Iniciando Servidor Backend FastAPI (Puerto 8000)...
start "DocuMind Backend (FastAPI)" cmd /k "cd /d %~dp0backend && .venv\Scripts\activate.bat && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

echo [2/3] Abriendo navegador en http://localhost:3000 ...
timeout /t 3 >nul
start http://localhost:3000

echo [3/3] Iniciando Servidor Frontend React (Puerto 3000)...
cd /d "%~dp0mockup"
call npm run dev
