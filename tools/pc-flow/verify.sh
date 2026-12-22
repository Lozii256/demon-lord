#!/usr/bin/env bash
# From this development checkout. Build both revisions and check the saved PC evidence.
set -euo pipefail
base=7d5cadce1c5af00c9ae1f0d9f37d67e6ee42ecd6
q=docs/validation/v0.12.25/pc-flow
w=$(mktemp -d)
echo "Scratch $w"
git archive "$base" king '*.mjs' package.json | tar -x -C "$w"
(cd "$w" && node build.mjs)
node build.mjs
html=dist/Demon-Lord-v0.12.25.html
node "$q/play/compare.mjs"
node "$q/play/progress.mjs"
node "$q/nodes/compare.mjs" "$q/nodes/base.json" "$q/nodes/final.json"
python3 -B "$q/qa/audit.py" "$w/$html" "$html" | cmp - "$q/qa/audit.json"
python3 - "$q" "$w/$html" "$html" <<'PY'
from pathlib import Path
import json,hashlib,sys
root=Path(sys.argv[1])
for build,names in zip(sys.argv[2:],(('nodes/base','play/before/1','play/before/3'),('nodes/final','play/after/1','play/after/3','play/progress','pact-preview'))):
    sha=hashlib.sha256(Path(build).read_bytes()).hexdigest()
    for name in names:
        record=json.loads((root/(name+'.json')).read_text())
        assert record.get('sha256',record.get('build'))==sha and record['errors']==[],name
p=json.loads((root/'pact-preview.json').read_text())
assert len(p['checks'])==5 and all(len(x['targets'])==8 and x['unchanged'] for x in p['checks'])
PY
node tools/check-handoff.mjs
