@echo off
title DocuMind Enterprise - Backend Real (FastAPI)
echo ======================================================
echo    Iniciando Backend Real (FastAPI + PostgreSQL)
echo    Documentacion Swagger: http://127.0.0.1:8000/docs
echo ======================================================
echo.

cd /d "%~dp0backend"
call .venv\Scripts\activate.bat
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
pause
