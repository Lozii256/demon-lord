"""Read-only validation of two standalone builds and their independent keyboard artifacts."""
import hashlib,json,re,subprocess,sys
from pathlib import Path
base='7d5cadce1c5af00c9ae1f0d9f37d67e6ee42ecd6'
root=Path(__file__).parent
def sha(data):return hashlib.sha256(data).hexdigest()
def read(name):return json.loads((root/(name+'.json')).read_bytes())
def git(*args):return subprocess.check_output(['git',*args])
def analyze(path):
    data=Path(path).read_bytes()
    match=re.search(rb'<script type="importmap">(.*?)</script>',data)
    return sha(data),data[:match.start()]+data[match.end():],json.loads(match[1])['imports']
old,current=map(analyze,sys.argv[1:3])
assert old[1]==current[1] and old[2].keys()==current[2].keys()
changed=[k for k in old[2] if old[2][k]!=current[2][k]]
assert changed==['dl/king/ui.mjs'],changed
source=[k for k in git('ls-tree','-r','--name-only',base).decode().splitlines()
        if k.startswith('king/') or ('/' not in k and k.endswith(('.mjs','.json')))]
touched=git('diff','--name-only',base,'--',*source).decode().splitlines()
assert touched==['king/ui.mjs'],touched
result=dict(base=base,before=old[0],after=current[0],sameOuterHTML=True,
            modules=len(current[2]),changed=changed,tracked=len(source),sourceChanges=touched)
for name,items in [('input',33),('focus',8)]:
    pre,post=[read(('' if name=='input' else 'focus-')+f) for f in ['before','after']]
    assert pre['build']==old[0] and post['build']==current[0]
    assert not pre['errors'] and not post['errors']
    key='tests' if name=='input' else 'events'
    assert len(pre[key])==len(post[key])==items
    fixed=[]
    for a,b in zip(pre[key],post[key],strict=True):
        assert b['ok']
        for field in ['name','width','expected','key','button']:
            assert a.get(field)==b.get(field)
        if not a['ok']:fixed.append(a.get('name') or a['button']+' '+a['key'])
    assert len(fixed)==items-pre['meetsTarget']
    result[name]=dict(before=pre['meetsTarget'],after=post['meetsTarget'],fixed=fixed)
    if name=='input':
        row=next(r for r in post[key] if r.get('focus'))
        assert row['focus']==['nodeTab:1','pickPact:2','pickPact:4','nodeTab:0','nodeTab:1']
        result['focusKept']=row['focus']
e=read('enter')
assert e['build']==current[0] and not e['errors']
assert len(e['events'])==24
for width in [1280,1600]:
    events=[r for r in e['events'] if r['width']==width]
    assert len(events)==12 and events[-1]['reload']['stones']==37
    assert events[-1]['reload']['pact']=='lone'
    assert events[-1]['reload']['nodes']==['training1','lone-1','elite-1']
result['enterChecks']=len(e['events'])
print(json.dumps(result,indent=2))
