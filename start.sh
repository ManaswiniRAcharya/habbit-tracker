#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
URL="http://127.0.0.1:8000"
echo "Starting GrowthPulse 2027 on $URL ..."
if command -v xdg-open >/dev/null 2>&1; then
  (sleep 1 && xdg-open "$URL") >/dev/null 2>&1 &
elif command -v open >/dev/null 2>&1; then
  (sleep 1 && open "$URL") >/dev/null 2>&1 &
fi
if command -v python3 >/dev/null 2>&1; then
  exec python3 server.py
else
  exec python server.py
fi
