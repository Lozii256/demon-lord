"""Recompute all result tables from the archived trials, verify independent cohorts."""
import sys,tempfile,subprocess as sp
from pathlib import Path
import json,lzma
from score import select,load,here,spec,save,stats,base
from multi import select_multi,second,groups
from report import main,confirm,seeds,index,summarize_runs
from cross import cross
import hashlib
src=here.parents[2]/'docs/validation/v0.12.25/ranged18'

def fresh_campaign(data,tmp):
    control=index(load(data/'fresh.jsonl.xz'))
    A=json.loads((data/'selected.json').read_text())['selected'][0]
    B=json.loads((data/'multi-selected.json').read_text())['common']
    cases=index(load(data/'fresh-campaign.jsonl.xz'))
    assert set(cases)=={(g,s) for g in groups for s in seeds(second['fresh'])}
    for key,x in cases.items():
        row=x['rows'][base]
        w=row['rounds'][1]
        assert (key in control)==bool(w and w[0]==x['goal'])
        assert list(x['rows'])==list(dict.fromkeys([base,A,B]))
        for c,r in x['rows'].items():
            if not r['active']:assert r==row
            assert r['active']==bool(w and w[1]==0 and c!=base)
            if key in control:
                m=control[key]['rows'][c]
                actual=r['rounds'][1]
                assert [actual[j] for j in (2,4,7,8,9,10)]==[m[k] for k in ('win','handAction','damage','taken','heal','t')]
    save(tmp/'fresh-campaign.csv',[dict(goal=g,id=c,**summarize_runs([r for r in cases.values() if r['goal']==g],c))
             for g in groups for c in dict.fromkeys([base,A,B])])
def verify(data):
    assert not (seeds(spec['holdout']) & seeds(spec['training']))
    assert not (seeds(second['fresh']) & (seeds(spec['holdout'])|seeds(spec['training'])))
    with tempfile.TemporaryDirectory() as t:
        tmp=Path(t)
        for name in ('timing','overlap','samples','position'):
            raw=lzma.open(data/(name+'.jsonl.xz'),'rb').read()
            output=sp.check_output([sys.executable,str(src/(name+'.py'))],input=raw)
            assert output==(data/(name+'.csv')).read_bytes(),name
        select(load(data/'training.jsonl.xz'),tmp)
        select_multi(data,tmp)
        main(data,tmp)
        cross(data,tmp)
        confirm(data,tmp)
        fresh_campaign(data,tmp)
        for p in sorted(tmp.iterdir()):
            assert p.read_bytes()==(data/p.name).read_bytes(),p.name
            print('OK',p.name)
        for p in sorted(data.glob('*.jsonl.xz')):
            print(p.name,len(load(p)),hashlib.sha256(p.read_bytes()).hexdigest())
if __name__=='__main__':
    if not __debug__:raise SystemExit('Assertions required')
    verify(Path(sys.argv[1]) if len(sys.argv)>1 else src)
