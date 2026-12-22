#!/usr/bin/env bash
set -euo pipefail
p=tools/balance-search/growth40
q=docs/validation/v0.12.25/growth40
w=$(mktemp -d)
python3 -B "$p/choose.py" "$q" "$w"
python3 -B "$p/report.py" "$q" "$w"
python3 -B "$p/decision.py" "$q" "$w"
for f in ranking.csv screen.csv selection.json decision.json paired.csv summary.csv waves.csv actors.csv runs.csv;do
  cmp "$q/$f" "$w/$f"
done
node --test "$p/growth40.test.mjs"
