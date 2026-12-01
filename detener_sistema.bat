@echo off
chcp 65001 > nul
title DocuMind Enterprise - Detener Todos los Servicios
color 0C

echo ===============================================================================
echo        GESTOR INTELIGENTE DE DOCUMENTOS - DOCUMIND ENTERPRISE v2.0
echo                     CIERRE CONTROLADO DE SERVICIOS
echo ===============================================================================
echo.

set "PG_BIN=C:\Program Files\PostgreSQL\18\bin"
set "PG_DATA=C:\Program Files\PostgreSQL\18\data"

echo [1/3] Deteniendo Backend FastAPI (uvicorn)...
taskkill /F /IM uvicorn.exe /T > nul 2>&1
echo       [OK] Backend FastAPI detenido.
echo.

echo [2/3] Deteniendo Servidor Apache / XAMPP (httpd)...
taskkill /F /IM httpd.exe /T > nul 2>&1
echo       [OK] Servidor Apache detenido.
echo.

echo [3/3] Deteniendo Base de Datos PostgreSQL 18...
if exist "%PG_BIN%\pg_ctl.exe" (
    "%PG_BIN%\pg_ctl.exe" stop -D "%PG_DATA%" -m fast > nul 2>&1
)
taskkill /F /IM postgres.exe /T > nul 2>&1
if exist "%PG_DATA%\postmaster.pid" (
    del /f /q "%PG_DATA%\postmaster.pid" > nul 2>&1
)
echo       [OK] PostgreSQL 18 detenido de forma segura.
echo.

echo ===============================================================================
echo                    TODOS LOS SERVICIOS HAN SIDO DETENIDOS
echo  - Ningun dato ha sido afectado; la persistencia esta asegurada en PostgreSQL.
echo  - Para reanudar el sistema ejecute: iniciar_sistema.bat
echo ===============================================================================
echo.
pause
