#!/usr/bin/env bash
# Rebuild from the two development revisions, then audit saved test evidence.
set -euo pipefail
q=docs/validation/v0.12.25/pc-skip
base=d2fb69a737363ea2765aec4f853b72f7b2c488ec
w=$(mktemp -d)
echo "Scratch $w"
git archive "$base" king '*.mjs' package.json | tar -x -C "$w"
(cd "$w" && node build.mjs)
node build.mjs
html=dist/Demon-Lord-v0.12.25.html
node "$q/qa/compare.mjs" "$w/$html" "$html"
node "$q/play/compare.mjs" > "$w/compared.json"
cat "$w/compared.json"
python3 - "$q" "$w/$html" "$html" "$w/compared.json" <<'PY'
from pathlib import Path
import hashlib,json,sys
root,base,final,comp=map(Path,sys.argv[1:])
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def read(name,build=None):
    data=json.loads((root/(name+'.json')).read_text())
    assert data['errors']==[],name
    if build:assert data['build']==build,name
    return data
a,b=sha(base),sha(final)
d=json.loads(comp.read_text())
assert d['sha256']==b
assert sum(row['rounds'] for row in d['compare'])==90
assert sum(len(row['stops']) for row in d['compare'])==10
assert sum(len(row['noCrisis']) for row in d['compare'])==18
for version,h in [('base',a),('final',b)]:
    rows=read('layout/'+version,h)['cases']
    assert len(rows)==12 and all(row['completed'] for row in rows)
    if version=='final':assert all(all(row['fit'].values()) for row in rows)
pace=read('speed')
assert (pace['base'],pace['final'])==(a,b)
rows=pace['tests']
assert len(rows)==8 and len({t['state'] for t in rows})==1
assert all(t['after']==t['speed'] and t['pauseEnabled'] for t in rows if t['version']=='final')
assert {t['speed'] for t in rows if t['reload'] and t['version']=='final'}=={1,2,3}
saved=read('continuity',b)
assert saved['reminderRestored'] and [x['history'] for x in saved['steps']]==[0,0,1,1]
assert all(x['hand']==100 and x['deferredStudies']==[[1,0]] for x in saved['steps'])
for name,n in [('input',33),('focus',8),('enter',24)]:
    d=read(name,b)
    rows=d['tests' if name=='input' else 'events']
    assert len(rows)==n
    if name=='enter':
        assert [r['reload']['stones'] for r in rows if 'reload' in r]==[37,37]
    else:
        assert all(row['ok'] for row in rows)
stats=json.loads((root/'regression.json').read_text())
assert stats['build']==b and stats['runs']['old']['testedSelections']==1008
for key,n in [('basic',199),('extra',26),('series',39)]:
    assert f'ℹ pass {n}' in stats['runs'][key] and 'ℹ fail 0' in stats['runs'][key]
extra=read('pc-improvements')
assert extra['sha256']==b and extra['passed']==len(extra['cases'])==26
print('Playback speed, continuity, responsive layout, input and prior PC checks OK')
PY
node tools/check-handoff.mjs
