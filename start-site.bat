@echo off
rem Build the client, then start the API server (port 4000) and a Cloudflare quick tunnel in their own windows.
cd /d "%~dp0client"
call npm run build || (echo Build failed & pause & exit /b 1)

start "TRISAK server" cmd /k "cd /d "%~dp0server" && npm start"
rem give the server a moment to listen before the tunnel forwards to it
timeout /t 3 /nobreak >nul
rem shortcut: quick tunnel gets a new random *.trycloudflare.com URL each run; use a named tunnel once a domain is on Cloudflare
rem --protocol http2: this network blocks QUIC (UDP 7844), so the default quic connection never comes up (error 1033)
start "TRISAK tunnel" cmd /k "cloudflared tunnel --protocol http2 --url http://localhost:4000"

echo Site URL: see the https://....trycloudflare.com line in the "TRISAK tunnel" window.
echo Close both windows (or Ctrl-C) to stop.
