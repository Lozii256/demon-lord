#!/usr/bin/env bash
# From the repository root, rebuild both revisions and cross-check the recorded browser runs.
set -euo pipefail
base=66bc9da7139ab747fcbf790d08ae850486c981ad
q=docs/validation/v0.12.25/pc-deferral
w=$(mktemp -d)
echo "Scratch $w"
git archive "$base" king '*.mjs' package.json | tar -x -C "$w"
(cd "$w" && node build.mjs)
node build.mjs
html=dist/Demon-Lord-v0.12.25.html
node "$q/play/compare.mjs"
python3 - "$q" "$w/$html" "$html" <<'PY'
from pathlib import Path
import hashlib, json, re, sys
root=Path(sys.argv[1])
def read(name):
    data=json.loads((root/(name+'.json')).read_text())
    assert not data['errors'],name
    return data
def build(file):
    raw=Path(file).read_bytes()
    _,table=re.split(br'<script type="importmap">(.*?)</script>',raw,maxsplit=1)[0:2]
    return hashlib.sha256(raw).hexdigest(),raw.replace(table,b'',1),json.loads(table)['imports']
a,b=map(build,sys.argv[2:])
assert a[1]==b[1] and a[2].keys()==b[2].keys()
changed=[k for k in a[2] if a[2][k]!=b[2][k]]
assert changed==['dl/king/ui.mjs']
for ver,folder,label,node in [(a,'before','base','node-before'),(b,'after','final','node-unlock')]:
    for f in ['/1','/3','-easy/3']:
        record=read('play/'+folder+f)
        assert record['sha256']==ver[0]
    layout=read('layout/'+label)
    assert layout['build']==ver[0] and len(layout['cases'])==10
    assert all(row['applied'] and (label=='base' or row['reactivated']==1) for row in layout['cases'])
    n=read(node)
    assert n['build']==ver[0] and len(n['tests'])==4
    assert {(x['mode'],x['open']) for x in n['tests']}=={(m,o) for m in ['easy','normal'] for o in [True,False]}
    if label=='final':
        assert all(t['deferred']==t['shown']==[1,2] and t['after']=='특화 2명 확인' and
                   t['stones']==0 and t['nodes']==['manual'] and t['phase']=='battle' for t in n['tests'])
qa=read('qa/results')
assert (qa['baseline'],qa['final'],qa['changed'],qa['modules'])==(a[0],b[0],changed,len(b[2]))
assert qa['passed']==len(qa['tests'])==13 and all(t['ok'] for t in qa['tests'])
for name,count in [('input',33),('focus',8),('enter',24)]:
    d=read(name)
    rows=d['tests' if name=='input' else 'events']
    assert d['build']==b[0] and len(rows)==count
    if name=='enter':
        assert [row['reload']['stones'] for row in rows if 'reload' in row]==[37,37]
    else:
        assert all(r['ok'] for r in rows)
print(len(b[2]),'modules, changed',changed,'| QA, layout, node, input evidence OK')
PY
node tools/check-handoff.mjs
