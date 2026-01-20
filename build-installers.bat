@echo off
REM Build Installers for RPN Calculator
REM Author: Jáder Vasque (jader.vasque@gmail.com)
REM
REM This script builds all installer variants:
REM   - Portable EXE (x64 and x86)
REM   - NSIS Installer (x64 and x86)  
REM   - MSI Installer (x64 and x86) - requires WiX Toolset
REM   - Inno Setup Installer (x64 and x86) - requires Inno Setup

echo ============================================
echo    RPN Calculator - Build Installers
echo ============================================
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
)

REM Create installer output directory
if not exist "installer" mkdir installer

echo.
echo [1/4] Building Electron packages...
echo.

REM Build x64
echo Building x64 packages...
call npm run build:x64
if errorlevel 1 (
    echo ERROR: x64 build failed!
    pause
    exit /b 1
)

REM Build x86
echo Building x86 packages...
call npm run build:x86
if errorlevel 1 (
    echo ERROR: x86 build failed!
    pause
    exit /b 1
)

echo.
echo [2/4] Building MSI installers (requires WiX Toolset)...
echo.

REM Check for WiX Toolset (v3, v4, v5, v6)
set "WIX_FOUND="
set "WIX_PATH="

REM Check WiX v6
if exist "C:\Program Files\WiX Toolset v6.0\bin\candle.exe" (
    set "WIX_FOUND=1"
    set "WIX_PATH=C:\Program Files\WiX Toolset v6.0\bin"
)
if exist "C:\Program Files (x86)\WiX Toolset v6.0\bin\candle.exe" (
    set "WIX_FOUND=1"
    set "WIX_PATH=C:\Program Files (x86)\WiX Toolset v6.0\bin"
)

REM Check WiX v5
if not defined WIX_FOUND if exist "C:\Program Files\WiX Toolset v5.0\bin\candle.exe" (
    set "WIX_FOUND=1"
    set "WIX_PATH=C:\Program Files\WiX Toolset v5.0\bin"
)

REM Check WiX v4
if not defined WIX_FOUND if exist "C:\Program Files (x86)\WiX Toolset v4.0\bin\candle.exe" (
    set "WIX_FOUND=1"
    set "WIX_PATH=C:\Program Files (x86)\WiX Toolset v4.0\bin"
)

REM Check WiX v3
if not defined WIX_FOUND if exist "C:\Program Files (x86)\WiX Toolset v3.14\bin\candle.exe" (
    set "WIX_FOUND=1"
    set "WIX_PATH=C:\Program Files (x86)\WiX Toolset v3.14\bin"
)
if not defined WIX_FOUND if exist "C:\Program Files (x86)\WiX Toolset v3.11\bin\candle.exe" (
    set "WIX_FOUND=1"
    set "WIX_PATH=C:\Program Files (x86)\WiX Toolset v3.11\bin"
)

REM Check if candle is in PATH
if not defined WIX_FOUND (
    where candle >nul 2>&1
    if not errorlevel 1 (
        set "WIX_FOUND=1"
    )
)

if defined WIX_FOUND (
    if defined WIX_PATH (
        echo Found WiX at: %WIX_PATH%
        set "PATH=%WIX_PATH%;%PATH%"
    )
    call npm run dist:msi
) else (
    echo WARNING: WiX Toolset not found. Skipping MSI generation.
    echo Install from: https://wixtoolset.org/releases/
)

echo.
echo [3/4] Building NSIS installers...
echo.
call npm run dist:nsis

echo.
echo [4/4] Building Inno Setup installers (requires Inno Setup)...
echo.

REM Check for Inno Setup
set "ISCC_PATH="
if exist "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" (
    set "ISCC_PATH=C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
) else if exist "C:\Program Files\Inno Setup 6\ISCC.exe" (
    set "ISCC_PATH=C:\Program Files\Inno Setup 6\ISCC.exe"
)

if defined ISCC_PATH (
    echo Building x64 Inno Setup installer...
    "%ISCC_PATH%" installer.iss
    
    echo Building x86 Inno Setup installer...
    "%ISCC_PATH%" /DArch=x86 installer.iss
) else (
    where iscc >nul 2>&1
    if errorlevel 1 (
        echo WARNING: Inno Setup not found. Skipping Inno Setup installers.
        echo Install from: https://jrsoftware.org/isdl.php
    ) else (
        echo Building x64 Inno Setup installer...
        iscc installer.iss
        
        echo Building x86 Inno Setup installer...
        iscc /DArch=x86 installer.iss
    )
)

echo.
echo ============================================
echo    Build Complete!
echo ============================================
echo.
echo Output files in:
echo   - dist\          (Electron builds, NSIS, MSI)
echo   - installer\     (Inno Setup installers)
echo.

dir /b dist\*.exe dist\*.msi 2>nul
dir /b installer\*.exe 2>nul

echo.
pause
