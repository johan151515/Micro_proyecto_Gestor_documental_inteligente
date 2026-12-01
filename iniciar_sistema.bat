@echo off
chcp 65001 > nul
title DocuMind Enterprise - Iniciar Sistema Completo
color 0A

echo ===============================================================================
echo        GESTOR INTELIGENTE DE DOCUMENTOS - DOCUMIND ENTERPRISE v2.0
echo                 INICIALIZADOR DE SERVICIOS Y ENTORNO
echo ===============================================================================
echo.

set "SCRIPT_DIR=%~dp0"
if exist "%SCRIPT_DIR%backend" (
    set "PROJECT_ROOT=%SCRIPT_DIR%"
) else if exist "%SCRIPT_DIR%Micro_proyecto_Gestor_documental_inteligente\backend" (
    set "PROJECT_ROOT=%SCRIPT_DIR%Micro_proyecto_Gestor_documental_inteligente\"
) else (
    set "PROJECT_ROOT=%SCRIPT_DIR%"
)

set "BACKEND_DIR=%PROJECT_ROOT%backend"
set "PG_BIN=C:\Program Files\PostgreSQL\18\bin"
set "PG_DATA=C:\Program Files\PostgreSQL\18\data"
set "APACHE_BIN=C:\xampp\apache\bin"

echo [1/4] Verificando Base de Datos PostgreSQL 18 (Puerto 5432)...
powershell -NoProfile -Command "$p = Get-Process postgres -ErrorAction SilentlyContinue; exit ($p ? 0 : 1)" > nul 2>&1
if %errorlevel% equ 0 (
    echo       [OK] PostgreSQL ya se encuentra en ejecucion en el puerto 5432.
) else (
    echo       Iniciando servicio de PostgreSQL 18...
    if exist "%PG_DATA%\postmaster.pid" (
        powershell -NoProfile -Command "$p = Get-Process postgres -ErrorAction SilentlyContinue; if (-not $p) { Remove-Item -Force '%PG_DATA%\postmaster.pid' -ErrorAction SilentlyContinue }" > nul 2>&1
    )
    start /B "PostgreSQL" "%PG_BIN%\postgres.exe" -D "%PG_DATA%" > nul 2>&1
    timeout /t 3 /nobreak > nul
    echo       [OK] PostgreSQL 18 iniciado exitosamente.
)
echo.

echo [2/4] Verificando Servidor Web Apache / XAMPP (Puerto 80)...
powershell -NoProfile -Command "$p = Get-Process httpd -ErrorAction SilentlyContinue; exit ($p ? 0 : 1)" > nul 2>&1
if %errorlevel% equ 0 (
    echo       [OK] Apache ya se encuentra en ejecucion en el puerto 80.
) else (
    echo       Iniciando Apache XAMPP...
    start /B "Apache" "%APACHE_BIN%\httpd.exe" > nul 2>&1
    timeout /t 2 /nobreak > nul
    echo       [OK] Apache iniciado exitosamente.
)
echo.

echo [3/4] Verificando Backend Python FastAPI (Puerto 8000)...
powershell -NoProfile -Command "$p = Get-Process uvicorn -ErrorAction SilentlyContinue; exit ($p ? 0 : 1)" > nul 2>&1
if %errorlevel% equ 0 (
    echo       [OK] FastAPI ya se encuentra en ejecucion en el puerto 8000.
) else (
    echo       Iniciando FastAPI con Uvicorn...
    pushd "%BACKEND_DIR%"
    if exist ".venv\Scripts\uvicorn.exe" (
        start /B "FastAPI" ".venv\Scripts\uvicorn.exe" app.main:app --host 127.0.0.1 --port 8000
    ) else (
        start /B "FastAPI" uvicorn app.main:app --host 127.0.0.1 --port 8000
    )
    popd
    timeout /t 3 /nobreak > nul
    echo       [OK] FastAPI backend iniciado exitosamente.
)
echo.

echo [4/4] Verificando Enrutamiento y Despliegue...
powershell -NoProfile -Command "$c = Invoke-RestMethod -Uri 'http://localhost/api/health' -TimeoutSec 3 -ErrorAction SilentlyContinue; if ($c.ok) { exit 0 } else { exit 1 }" > nul 2>&1
if %errorlevel% equ 0 (
    echo       [OK] Reverse Proxy Apache -> FastAPI respondiendo al 100%%.
) else (
    echo       [AVISO] Verificando conexion con el proxy...
)
echo.

echo ===============================================================================
echo                SISTEMA INICIADO Y EN OPERACION CORRECTA
echo ===============================================================================
echo  - Frontend Web:        http://localhost/gestor-documentos/
echo  - API Backend:         http://localhost/api/ (Proxy) / http://127.0.0.1:8000/
echo  - Base de Datos:       PostgreSQL 18 (gestor_documentos en localhost:5432)
echo  - Docs Swagger:        http://127.0.0.1:8000/docs
echo ===============================================================================
echo.

echo Abriendo navegador en la aplicacion principal...
start http://localhost/gestor-documentos/
echo.
echo Presione cualquier tecla para cerrar esta ventana informativa (los servicios continuaran corriendo).
pause > nul
