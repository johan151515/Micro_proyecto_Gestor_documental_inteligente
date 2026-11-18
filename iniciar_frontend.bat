@echo off
title DocuMind Enterprise - Frontend (React)
echo ======================================================
echo    Iniciando Frontend (React 19 + Tailwind v4)
echo    Abriendo en: http://localhost:3000
echo ======================================================
echo.

cd /d "%~dp0mockup"
timeout /t 2 >nul
start http://localhost:3000
call npm run dev
pause
