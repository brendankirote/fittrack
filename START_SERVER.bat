@echo off
title FitTrack Server – Brenda Nkirote JKUAT
color 0A

echo.
echo  =====================================================
echo   FitTrack Fitness Tracking System
echo   Student: Brenda Nkirote  ^|  JKUAT  ^|  HDB212-0290/2022
echo  =====================================================
echo.

:: Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo  ERROR: Node.js is not installed!
    echo  Please download it from https://nodejs.org
    echo  Choose the LTS version and install it.
    echo.
    pause
    exit /b 1
)

echo  Node.js found: 
node --version
echo.

:: Check if node_modules exists, if not run npm install
if not exist "node_modules" (
    echo  Installing dependencies for the first time...
    echo  This may take a minute...
    echo.
    npm install
    echo.
)

:: Check if .env has been configured
findstr /C:"YOUR_GOOGLE_CLIENT_ID_HERE" .env >nul 2>&1
if %errorlevel% equ 0 (
    echo  WARNING: Google Client ID not set in .env file
    echo  Google Fit sync will not work until you add your credentials.
    echo  See README.md for instructions.
    echo.
)

echo  Starting FitTrack server...
echo.
echo  Open your browser and go to:
echo.
echo    http://localhost:3000
echo.
echo  Press Ctrl+C to stop the server.
echo  =====================================================
echo.

node server.js

pause
