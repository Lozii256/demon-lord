#!/usr/bin/env bash
set -euo pipefail
q=docs/validation/v0.12.25/passage28/early
w=${1:?output directory}
mkdir -p "$w"
[[ ! -e "$w/pair.jsonl.xz" ]]
for i in 0 1; do
 node "$q/pair.mjs" "$i" > "$w/pair.$i.jsonl" &
 ids+=($!)
done
for id in "${ids[@]}";do wait "$id";done
python3 -B - "$w" <<'PY'
import json,lzma,sys
from pathlib import Path
root=Path(sys.argv[1])
rows=[line for i in range(2) for line in (root/f'pair.{i}.jsonl').read_bytes().splitlines(keepends=True)]
with lzma.open(root/'pair.jsonl.xz','xb') as out:
 for line in sorted(rows,key=lambda x: tuple(json.loads(x)[k] for k in ('id','seed','r'))):
  out.write(line)
PY
