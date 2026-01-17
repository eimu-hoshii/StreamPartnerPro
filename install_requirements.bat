@echo off
echo ===================================================
echo   StreamPartnerPro - Dependency Installer
echo ===================================================
echo.
echo Installing Python libraries...
echo This may take a few minutes depending on your internet connection.
echo.

cd /d "%~dp0"
python -m pip install -r resources/backend/requirements.txt

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Installation failed.
    echo Please ensure Python 3.10+ is installed and added to PATH.
    pause
    exit /b %errorlevel%
)

echo.
echo [SUCCESS] All dependencies installed!
echo You can now run StreamPartnerPro.exe.
echo.
pause
