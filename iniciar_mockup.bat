@echo off
title DocuMind Enterprise - Mockup (Python)
echo ======================================================
echo    Iniciando DocuMind Enterprise Mockup con Python
echo ======================================================
echo.

cd /d "%~dp0"

set "PY_EXE=C:\Users\USUARIO\AppData\Local\Programs\Python\Python312\python.exe"

if exist "%PY_EXE%" (
    echo [1/2] Usando Python 3.12: %PY_EXE%
    echo [2/2] Iniciando servidor y abriendo navegador en http://localhost:3000
    echo Presiona Ctrl + C en cualquier momento para detenerlo.
    echo.
    "%PY_EXE%" iniciar_mockup.py
    pause
    exit /b
)

echo [1/2] Usando python del sistema...
python iniciar_mockup.py
pause
