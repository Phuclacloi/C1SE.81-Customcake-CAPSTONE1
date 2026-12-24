@echo off
title CustomCakeAI - All Services Launcher (C1SE.81)
color 0A

echo ======================================================================
echo          CUSTOMCAKEAI - FULL SYSTEM STARTUP (C1SE.81)
echo ======================================================================

set ROOT_DIR=%~dp0

:: 1. Start Infrastructure (PostgreSQL 5432 & MinIO 9000/9001)
echo [1/4] Khoi dong Ha tang (PostgreSQL 16 & MinIO S3)...
call "%ROOT_DIR%tools\start-local-services.bat" --nopause

:: 2. Check 9router (Port 20128)
echo [2/4] Kiem tra 9router LLM Proxy (Port 20128)...
netstat -ano | findstr :20128 >nul
if %errorlevel% equ 0 (
    echo     - 9router dang hoat dong tren port 20128 [OK]
) else (
    echo     - [CANH BAO] 9router chua chay! Hay mo terminal va chay: 9router start
)

set "PYTHON=%ROOT_DIR%BE_cakeAI\.venv\Scripts\python.exe"
if not exist "%PYTHON%" set "PYTHON=python"

:: 3. Start AI Microservice (Port 8001)
echo [3/4] Khoi dong AI Microservice (Port 8001)...
start "CustomCakeAI - AI Microservice (8001)" cmd /k "cd /d %ROOT_DIR%AI && "%PYTHON%" -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload"

:: 4. Start Core Backend FastAPI (Port 8000)
echo [4/5] Khoi dong Core Backend FastAPI (Port 8000)...
start "CustomCakeAI - Core Backend (8000)" cmd /k "cd /d %ROOT_DIR%BE_cakeAI && "%PYTHON%" -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

:: 5. Start Frontend Next.js (Port 3000)
echo [5/5] Khoi dong Frontend Next.js 14 (Port 3000)...
start "CustomCakeAI - Frontend Web (3000)" cmd /k "cd /d %ROOT_DIR%FE_cakeAI && npm run dev"

echo.
echo ======================================================================
echo   DANG CHO HE THONG KHOI TAO HOAN TAT (10 giay)...
echo   Vui long giu cac cua so Backend, AI va Frontend mo trong suot qua trinh su dung!
echo ======================================================================
timeout /t 10 /nobreak >nul
start "" "http://localhost:3000/menu"

echo.
echo ======================================================================
echo   TAT CA CAC DICH VU DA DUOC KHOI DONG THANH CONG!
echo   ------------------------------------------------------------------
echo   * Web App Client:    http://localhost:3000 (Menu: /menu, Studio: /studio)
echo   * Backend Docs:      http://127.0.0.1:8000/docs
echo   * AI Microservice:   http://127.0.0.1:8001/health
echo   * MinIO S3 Console:  http://127.0.0.1:9001 (minioadmin / minioadmin)
echo   * PostgreSQL 16:     localhost:5432 (customcakeai_db)
echo   * 9router LLM Proxy: http://127.0.0.1:20128
echo ======================================================================
echo.
pause
