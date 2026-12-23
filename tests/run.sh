#!/usr/bin/env bash
set -eu
: "${CHROME:?Set CHROME to Chromium path}"
node tests/integrity.mjs
for test in field driving touch campaign recovery towers; do python3 "tests/$test.py"; done
node server.mjs &
PID=$!
trap 'kill "$PID"' EXIT
sleep 1
python3 tests/partner.py
node soak.mjs "${SOAK_SECONDS:-60}"
