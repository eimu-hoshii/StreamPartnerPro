@echo off
cd /d %~dp0

echo ============================================
echo   Stream Partner Pro - All-in-One Launcher
echo ============================================

echo [1/3] Checking Backend Dependencies...
cd backend
python -m pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo Failed to install backend dependencies.
    pause
    exit /b
)
cd ..

echo [2/3] Starting Backend Server...
start "SPP Backend" /min cmd /k "cd backend && python -u -m uvicorn server:socket_app --host 127.0.0.1 --port 5001"

echo Waiting for Backend to be ready...
timeout /t 5 /nobreak >nul

echo [3/3] Starting Frontend App...
cd frontend
echo Installing Frontend Dependencies (if needed)...
call npm install
echo Launching Electron...
start "SPP Frontend" /min npm run electron:dev

echo.
echo All systems started! 
echo.
