@echo off
cd /d "%~dp0"
echo Starting GrowthPulse 2027 on http://127.0.0.1:8000 ...
start "" "http://127.0.0.1:8000"
python server.py
pause
