@echo off
title Harvest Haven

echo Starting server...
start "Farm Server" cmd /c "cd /d "%~dp0server" && npm run dev"

echo Starting client...
start "Farm Client" cmd /c "cd /d "%~dp0client" && npm run dev"

echo Server: http://localhost:3001
echo Client: http://localhost:5173
pause
