@echo off
setlocal
title CustomCakeAI - Full Project Launcher
color 0A

set "ROOT_DIR=%~dp0"
set "BE_DIR=%ROOT_DIR%CODE\BE_cakeAI"
set "AI_DIR=%ROOT_DIR%CODE\AI"
set "FE_DIR=%ROOT_DIR%CODE\FE_cakeAI"
set "PYTHON=%BE_DIR%\.venv\Scripts\python.exe"

if not exist "%PYTHON%" set "PYTHON=python"

:MENU
cls
echo ================================================================
echo              CUSTOMCAKEAI - PROJECT LAUNCHER
echo ================================================================
echo  [1] Start all services (PG, MinIO, AI :8001, BE :8000, FE :3000)
echo  [2] Install / update dependencies
echo  [3] Check service ports
echo  [4] Re-index Recommendation Catalog (CLIP Embeddings)
echo  [5] Run Automated Tests (AI + BE + FE TypeCheck)
echo  [6] Exit
echo ================================================================
set "CHOICE="
set /p "CHOICE=Enter your choice: "

if "%CHOICE%"=="1" goto START_ALL
if "%CHOICE%"=="2" goto INSTALL
if "%CHOICE%"=="3" goto STATUS
if "%CHOICE%"=="4" goto REINDEX_RECOMMEND
if "%CHOICE%"=="5" goto RUN_TESTS
if "%CHOICE%"=="6" goto END
echo Invalid choice.
pause
goto MENU

:START_ALL
cls
echo Starting local infrastructure...
if exist "%ROOT_DIR%tools\pgsql\bin\postgres.exe" (
    start "CustomCakeAI - PostgreSQL 5432" /MIN "%ROOT_DIR%tools\pgsql\bin\postgres.exe" -D "%ROOT_DIR%storage\pgsql_data" -p 5432
) else (
    echo [WARN] PostgreSQL executable was not found.
)

if exist "%ROOT_DIR%tools\minio\minio.exe" (
    set "MINIO_ROOT_USER=minioadmin"
    set "MINIO_ROOT_PASSWORD=minioadmin"
    start "CustomCakeAI - MinIO 9000" /MIN "%ROOT_DIR%tools\minio\minio.exe" server "%ROOT_DIR%storage\minio_data" --address :9000 --console-address :9001
) else (
    echo [WARN] MinIO executable was not found.
)

timeout /t 2 /nobreak >nul

echo Starting AI microservice (CLIP ONNX + Studio) on http://127.0.0.1:8001 ...
start "CustomCakeAI - AI 8001" cmd /k "cd /d "%AI_DIR%" && "%PYTHON%" -m uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload"

echo Starting backend API on http://127.0.0.1:8000 ...
start "CustomCakeAI - Backend 8000" cmd /k "cd /d "%BE_DIR%" && "%PYTHON%" -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

if exist "%ROOT_DIR%tools\cloudflared.exe" (
    echo Starting Cloudflare quick tunnel for the backend API...
    start "CustomCakeAI - Cloudflare Tunnel" cmd /k "cd /d "%ROOT_DIR%tools" && cloudflared.exe tunnel --url http://127.0.0.1:8000 --no-autoupdate"
) else (
    echo [WARN] tools\cloudflared.exe was not found. Cloudflare tunnel was skipped.
)

echo Starting frontend on http://localhost:3000 ...
start "CustomCakeAI - Frontend 3000" cmd /k "cd /d "%FE_DIR%" && npm run dev"

echo.
echo ================================================================
echo  Waiting for Backend API (port 8000) to be ready...
echo  Please keep all command prompt windows open while using the app!
echo ================================================================
powershell -NoProfile -Command "$ready = $false; for ($i = 0; $i -lt 30; $i++) { try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/docs' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { $ready = $true; break } } catch {}; Start-Sleep -Seconds 1 }; if ($ready) { Write-Host '[OK] Backend API is ready!' -ForegroundColor Green } else { Write-Host '[WARN] Backend is still starting up, please wait a moment and refresh.' -ForegroundColor Yellow }"
start "" "http://localhost:3000/menu"

echo.
echo All project services have been launched.
echo Frontend Menu:   http://localhost:3000/menu
echo Frontend Studio: http://localhost:3000/studio
echo Sales Catalog:   http://localhost:3000/sales/catalog
echo Backend Docs:    http://127.0.0.1:8000/docs
echo AI Health:       http://127.0.0.1:8001/health
echo Cloudflare:      see the public https URL printed in its service window
echo.
echo Keep the service windows open while using the project.
pause
goto MENU

:INSTALL
cls
echo Installing backend and AI Python dependencies...
where uv >nul 2>&1
if %errorlevel%==0 (
    if exist "%BE_DIR%\requirements.txt" (
        uv pip install --python "%PYTHON%" -r "%BE_DIR%\requirements.txt"
        uv pip install --python "%PYTHON%" pyyaml minio httpx fastembed pillow
    )
) else (
    if exist "%BE_DIR%\requirements.txt" (
        "%PYTHON%" -m pip install -r "%BE_DIR%\requirements.txt"
        "%PYTHON%" -m pip install pyyaml minio httpx fastembed pillow
    ) else (
        echo [WARN] Backend requirements.txt was not found.
    )
)

echo Installing frontend dependencies...
if exist "%FE_DIR%\package.json" (
    cd /d "%FE_DIR%"
    call npm install
) else (
    echo [WARN] Frontend package.json was not found.
)
pause
goto MENU

:STATUS
cls
echo Checking active service ports (5432 PG, 9000 MinIO, 8001 AI, 8000 BE, 3000 FE)...
netstat -ano | findstr ":5432 :9000 :8001 :8000 :3000" | findstr "LISTENING"
echo.
pause
goto MENU

:REINDEX_RECOMMEND
cls
echo Ensuring cake_embeddings pgvector table exists...
cd /d "%BE_DIR%"
"%PYTHON%" scripts\migrate_cake_embeddings.py
echo.
echo Indexing all catalog cakes with CLIP ONNX...
"%PYTHON%" scripts\embed_catalog.py
echo.
pause
goto MENU

:RUN_TESTS
cls
echo [1/3] Running AI Microservice Tests...
"%PYTHON%" -m pytest "%AI_DIR%\tests\test_clip_embedding.py" "%AI_DIR%\tests\test_sketch_pipeline.py" -v
echo.
echo [2/3] Running Backend Recommendation, Menu E2E, Counter POS & Evaluation Tests...
"%PYTHON%" -m pytest "%BE_DIR%\tests\test_counter_pos_flows.py" "%BE_DIR%\tests\test_menu_order_e2e_flows.py" "%BE_DIR%\tests\test_recommendation_service.py" "%BE_DIR%\tests\test_recommendation_api.py" "%BE_DIR%\tests\test_eval_metrics.py" "%BE_DIR%\tests\test_sketch_gateway.py" "%BE_DIR%\tests\test_live_sales_indexing.py" -v
echo.
echo [3/3] Running Frontend TypeScript Check...
cd /d "%FE_DIR%"
call npx tsc --noEmit
echo.
pause
goto MENU

:END
endlocal
exit /b 0
