@echo off
setlocal
cd /d "%~dp0"
echo.
echo  VEQUEAIL - Unified Email Workspace
echo  ----------------------------------
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 22 LTS or newer from https://nodejs.org/
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 goto failed
)
echo Starting the Vequeail web app and API...
call npm run dev
goto end
:failed
echo.
echo Installation failed. Check the error above and try npm install again.
pause
:end
endlocal
