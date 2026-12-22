#!/usr/bin/env bash
# Bash, Node 24, Python 3, xz. Run at repository root. Use a new output directory.
set -euo pipefail
l=docs/validation/v0.12.25/growth40/loss
w=${1:?output directory required}
mkdir -p "$w"
node "$l/audit.mjs" 0 2 > "$w/even.jsonl" & pid=$!
node "$l/audit.mjs" 1 2 > "$w/odd.jsonl"
wait "$pid"
cat "$w"/{even,odd}.jsonl | xz -c -T1 > "$w/round40.jsonl.xz"
node "$l/reserve.mjs" | xz -c -T1 > "$w/hold.jsonl.xz"
python3 -B "$l/report.py" "$w"
