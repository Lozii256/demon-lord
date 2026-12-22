#!/usr/bin/env bash
set -euo pipefail
q=docs/validation/v0.12.25/passage28/early
w=${1:?output directory}
mkdir -p "$w"
[[ ! -e "$w/four.jsonl.xz" ]]
for i in 0 1; do
 node "$q/four.mjs" "$i" > "$w/four.$i.jsonl" &
 ids+=($!)
done
for id in "${ids[@]}";do wait "$id";done
python3 -B - "$w" <<'PY'
import json,lzma,sys
from pathlib import Path
root=Path(sys.argv[1])
rows=[line for i in range(2) for line in (root/f'four.{i}.jsonl').read_bytes().splitlines(keepends=True)]
with lzma.open(root/'four.jsonl.xz','xb') as out:
 for line in sorted(rows,key=lambda x: json.loads(x)['seed']):
  out.write(line)
PY
