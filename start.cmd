@echo off
setlocal
cd /d "%~dp0"
title Personal Life Workbench
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1"
set "EXIT_CODE=%ERRORLEVEL%"
if not "%EXIT_CODE%"=="0" (
    echo.
    echo Failed to start the personal workbench.
    echo Review startup.log in this folder.
    echo.
    pause
)
endlocal & exit /b %EXIT_CODE%
