#!/usr/bin/env bash
# Run from the repository root. Only write to a new output directory.
set -euo pipefail
q=docs/validation/v0.12.25/passage28/early
w=${1:?output directory}
phase=${2:?screen or holdout}
[[ "$phase" = screen || "$phase" = holdout ]]
mkdir -p "$w"
[[ ! -e "$w/$phase.jsonl.xz" ]]
for i in 0 1; do
 node "$q/run.mjs" "$phase" "$i" 2 "$w/selection.json" > "$w/$phase.$i.jsonl" &
 ids+=($!)
done
for id in "${ids[@]}"; do wait "$id"; done
python3 -B - "$w" "$phase" <<'PY'
import json,lzma,sys
from pathlib import Path
root=Path(sys.argv[1])
phase=sys.argv[2]
rows=[line for i in range(2) for line in (root/f'{phase}.{i}.jsonl').read_bytes().splitlines(keepends=True)]
with lzma.open(root/(phase+'.jsonl.xz'),'xb') as out:
 for line in sorted(rows,key=lambda x:json.loads(x)['seed']):
  out.write(line)
PY
