#!/usr/bin/env bash
# Run from repository root. Place all regenerated files in the specified folder.
set -euo pipefail
q=docs/validation/v0.12.25/passage28/growth
w=${1:?output directory required}
node "$q/trial.mjs" original 0 1 > "$w/original.jsonl"
node "$q/trial.mjs" fresh 0 2 > "$w/fresh0.jsonl" & pid=$!
node "$q/trial.mjs" fresh 1 2 > "$w/fresh1.jsonl"
wait "$pid"
cat "$w"/{original,fresh0,fresh1}.jsonl | xz -c -T1 > "$w/trial.jsonl.xz"
node "$q/trial.mjs" retention 0 1 "$w/trial.jsonl.xz" | xz -c -T1 > "$w/retention.jsonl.xz"
python3 -B "$q/report.py" "$w" "$w"
