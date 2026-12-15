@echo off
rem Update a running site: rebuild the client and restart the API server.
rem The "TRISAK tunnel" window is left alone, so the site URL stays the same.
cd /d "%~dp0client"
rem a failed build stops here, before the running server is touched
call npm run build || (echo Build failed - the site keeps running the old version. & pause & exit /b 1)

rem close the old server window (and node inside it), then anything still holding port 4000
taskkill /fi "WINDOWTITLE eq TRISAK server*" /t /f >nul 2>&1
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }"

start "TRISAK server" cmd /k "cd /d "%~dp0server" && npm start"

echo Updated. Refresh the site in the browser; the tunnel URL has not changed.
timeout /t 5
