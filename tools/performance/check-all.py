"""Check archived runs from the repository root. Pass the evidence directory."""
import json,subprocess,sys
from pathlib import Path
q=Path(sys.argv[1])
def rows(name):
 return list(map(json.loads,(q/(name+'.jsonl')).read_text().splitlines()))
def check(path,*args):
 subprocess.run([sys.executable,'tools/'+path+'.py',*args],check=True)
check('performance/compare',q/'measure.jsonl',q/'repeat.jsonl')
check('performance/check',q/'base.jsonl',q/'final.jsonl')
sha=rows('final')[0]['sha']
for name in ['layout','audio','impact','critical','cast','fall']:
 data=rows(name)
 assert data and all(r['sha']==sha for r in data),name
controls=rows('controls')
assert len(controls)==4 and all(r['sha']==sha and not r['err'] and not r['count']['blocked'] for r in controls)
print('controls',sum(r['count']['buttons'] for r in controls))
layout=rows('layout')
assert len(layout)==12 and len({(r['r'],r['speed'],r['width']) for r in layout})==12
assert all(not r['err'] and r['count']['frames']>0 for r in layout)
assert all(not r['count'][key] for r in layout for key in ('barBar','numBar','numNum'))
print('layout',sum(r['count']['frames'] for r in layout),'frames')
for name in ['impact','critical','cast']:check(name+'/check',q/(name+'.jsonl'))
check('contact/check',q.parent/'contact/final.jsonl',q/'audio.jsonl')
check('fall/jump',q.parent/'fall/jump-before.jsonl',q/'fall.jsonl')
update=json.loads((q/'update.json').read_text())
assert not update['errors'] and update['results'][-1]['html']==sha
assert len({r['state'] for r in update['results']})==1
print('PASS',sha)
