@echo off
setlocal
chcp 65001 >nul
title Mirage Lens
cd /d "%~dp0"
set CACTUS_TELEMETRY=0
set DO_NOT_TRACK=1
set HF_HUB_DISABLE_SYMLINKS_WARNING=1

echo.
echo   Mirage Lens  -  by Hossamudin Hassan
echo   Free for the community. Runs privately on this computer.
echo.

if exist ".venv\Scripts\python.exe" goto installed

rem ---------- find Python ----------
call :findpy
if defined PY goto makevenv

echo   Python is needed (free, about 30 MB) but was not found.
where winget >nul 2>nul
if errorlevel 1 goto manualpy
set /p ANS="  Install Python automatically now? (Y/N): "
if /i not "%ANS%"=="Y" goto manualpy
winget install -e --id Python.Python.3.12 --scope user --accept-source-agreements --accept-package-agreements
rem winget does not refresh PATH in this window: look in the default install folder
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set PY="%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
if not defined PY call :findpy
if defined PY goto makevenv

:manualpy
echo.
echo   1. Install Python from https://www.python.org/downloads/
echo      IMPORTANT: tick "Add python.exe to PATH" on the first screen.
echo   2. Then double-click start.bat again.
echo.
start "" https://www.python.org/downloads/
pause
exit /b 1

:makevenv
echo   First start: setting things up. This takes 1-3 minutes, only once...
%PY% -m venv .venv || goto fail

:installed
rem install or update packages only when requirements.txt changed (so later starts work offline)
fc /b requirements.txt ".venv\installed.txt" >nul 2>nul
if not errorlevel 1 goto run
echo   Installing packages...
".venv\Scripts\python.exe" -m pip install --upgrade pip -q
".venv\Scripts\python.exe" -m pip install -r requirements.txt -q || goto fail
copy /y requirements.txt ".venv\installed.txt" >nul

:run
".venv\Scripts\python.exe" app\server.py
pause
exit /b 0

:findpy
set PY=
py -3 -c "import sys,struct; sys.exit(0 if sys.version_info>=(3,9) and struct.calcsize('P')==8 else 1)" >nul 2>nul && set PY=py -3 && exit /b 0
python -c "import sys,struct; sys.exit(0 if sys.version_info>=(3,9) and struct.calcsize('P')==8 else 1)" >nul 2>nul && set PY=python && exit /b 0
exit /b 0

:fail
echo.
echo   Setup failed. Check your internet connection and try again.
echo   For help, run:  python check_device.py
pause
exit /b 1
