@echo off
setlocal
echo ==========================================
echo    StreamPartnerPro Build Script
echo ==========================================

cd /d "%~dp0"

echo.
echo [0/3] Cleaning up previous processes...
taskkill /F /IM "StreamPartnerPro.exe" 2>nul
timeout /t 2 /nobreak >nul

echo.
echo [1/3] Skipping Backend Build (Source Distribution)
REM Backend is now distributed as source code in 'resources/backend'

echo.
echo [2/3] Building Frontend ^& Packaging (Electron Builder)...
cd frontend
rmdir /s /q dist
rmdir /s /q dist-electron
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] npm install failed.
    exit /b %errorlevel%
)

call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Frontend build/package failed.
    exit /b %errorlevel%
)
cd ..

echo.
echo ==========================================
echo    Build Complete!
echo    Output: frontend\dist
echo ==========================================
pause
