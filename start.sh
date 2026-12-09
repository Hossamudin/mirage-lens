#!/usr/bin/env bash
# Mirage Lens - by Hossamudin Hassan. macOS / Linux launcher.
set -e
cd "$(dirname "$0")"
export CACTUS_TELEMETRY=0 DO_NOT_TRACK=1

echo
echo "  Mirage Lens  -  by Hossamudin Hassan"
echo "  Free for the community. Runs privately on this computer."
echo

if [ ! -x .venv/bin/python ]; then
  PY=""
  for c in python3.13 python3.12 python3.11 python3.10 python3; do
    if command -v "$c" >/dev/null && "$c" -c 'import sys; sys.exit(0 if sys.version_info>=(3,9) else 1)'; then PY="$c"; break; fi
  done
  if [ -z "$PY" ]; then
    echo "  Python 3.10+ is needed. Install it from https://www.python.org/downloads/ and run this again."
    [ "$(uname)" = "Darwin" ] && open "https://www.python.org/downloads/"
    exit 1
  fi
  echo "  First start: setting things up (1-3 minutes, only once)..."
  "$PY" -m venv .venv
fi

# install or update packages only when requirements.txt changed (later starts work offline)
if ! cmp -s requirements.txt .venv/installed.txt; then
  echo "  Installing packages..."
  .venv/bin/python -m pip install -q --upgrade pip
  .venv/bin/python -m pip install -q -r requirements.txt
  cp requirements.txt .venv/installed.txt
fi

exec .venv/bin/python app/server.py
