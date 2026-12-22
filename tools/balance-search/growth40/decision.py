"""Check release criteria for optional advice. Use outcomes, never the seed, to audit."""
from pathlib import Path
import sys,json,csv,lzma
root,out=map(Path,sys.argv[1:])
rows={(v['phase'],v['goal'],v['arm']):v for v in csv.DictReader((root/'summary.csv').open())}
plan=json.loads(Path(__file__).with_name('plan.json').read_text())
def reasons(arm,phases,control,aggregate):
    fails=[]
    for ph in phases:
        b=rows[ph,'all','base']
        a=rows[ph,'all',arm]
        for k in ['n40','win40','clear']:
            if int(a[k])<int(b[k])+int(k=='win40'):fails.append(ph+'/'+k)
    for g in plan['groups']:
        for k in ['win40','clear']:
            if int(rows[aggregate,g,arm][k])<int(rows[aggregate,g,'base'][k]):fails.append(g+'/'+k)
    if int(rows[control,'all',arm]['changed']):fails.append(control)
    return fails
excluded={k:reasons(k,['test','confirm','extraA','extraB'],'mixed','initial') for k in json.loads((root/'selection.json').read_text())['test'] if k!='base'}
assert all(excluded.values())
remaining=reasons('four',['replicaA','replicaB'],'replicaMixed','replicas')
assert not remaining
def key(x):return x['seed'],x['id']
def load(file):return {key(v):v for v in map(json.loads,lzma.open(root/(file+'.jsonl.xz')))}
def outcome(v):
    w=v['w'][9] if v['end']>=40 else {}
    return [w.get(k) for k in ['actual','life','hand','win','after']]+[v['end'],v['clear']]
fields=['party','life40','hand40','won40','after40','end','clear']
pairs=[]
for phase in ['replicaA','replicaB','replicaMixed']:
    tr=load('trial-'+phase)
    rerun=load('played-'+phase)
    assert tr.keys()==rerun.keys()
    for k,x in sorted(tr.items()):
        a=x['rows'][x['same'].get('four','four')]
        b=x['rows']['base']
        r=rerun[k]
        assert (a['end'],a['clear'])==(r['end'],r['clear'])
        assert r['tips']==8*r['rounds'] and r['cain']<=1
        assert bool(r['tips'])==bool(a['moves'])
        if phase=='replicaMixed':assert a==b and r['tips']==0
        pairs.append([phase,*k,*outcome(b),*outcome(a),r['rounds'],r['tips']])
with (out/'paired.csv').open('w',newline='') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow(['phase','seed','goal']+[p+'_'+k for p in ['base','four'] for k in fields]+['rounds','tips'])
    w.writerows(pairs)
(out/'decision.json').write_text(json.dumps(dict(excluded=excluded,followFailures=remaining,played=len(pairs),
    displayRounds=sum(v[-2] for v in pairs),positions=sum(v[-1] for v in pairs)),indent=2)+'\n')
