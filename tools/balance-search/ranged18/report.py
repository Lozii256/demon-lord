"""Reconcile the per-fight, full-run and other-composition controls."""
import sys,json
from pathlib import Path
from statistics import median
from score import base,grid,stats,save,spec,load
from multi import second,groups

def index(xs):
    rows={(x['goal'],x['seed']):x for x in xs}
    assert len(rows)==len(xs)
    return rows
def seeds(spec):
    return {i for lo,hi in spec for i in range(lo,hi+1)}
def summarize_runs(cases,c):
    x=[r['rows'][c] for r in cases]
    a=[r['rows'][base] for r in cases]
    def reached(t):return sum(v['r']>=t for v in x)
    def change(t):return sum(v['r']>=t and b['r']<t for b,v in zip(a,x)),sum(b['r']>=t and v['r']<t for b,v in zip(a,x))
    def at(t):return [v['rounds'][t-17] for v in x if v['r']>=t]
    def won(t):return sum(v[2] for v in at(t))
    def terminated(t):return sum(v['r']==t and not v['win'] for v in x)
    def med(t,i):
        r=at(t)
        return median(v[i] for v in r) if r else ''
    return dict(n=len(x),active=sum(v['active'] for v in x),reach18=reached(18),win18=won(18),end18=terminated(18),
        reach19=reached(19),win19=won(19),end19=terminated(19),reach20=reached(20),new20=change(20)[0],drop20=change(20)[1],
        win20=won(20),lifeMed20=med(20,3),stars3Med20=med(20,5),rankMed20=med(20,6),reach21=reached(21),
        reach30=reached(30),reach40=reached(40),reach60=reached(60),clear=sum(v['win'] for v in x),
        endMed=median(v['r'] for v in x),later=sum(v['r']>b['r'] for b,v in zip(a,x)),
        earlier=sum(v['r']<b['r'] for b,v in zip(a,x)),sameRecord=sum(dict(v,active=False)==b for v,b in zip(x,a)))
def cross_rows(fixed,arm):
    tab=[]
    for g in spec['goals']:
        a=[x for x in fixed.values() if x['goal']==g]
        for subgroup,rows in [('all',a),('exact',[x for x in a if x['actual']==g]),('mixed',[x for x in a if not x['allRanged']])]:
            if not rows:continue
            for scope,c in [('base',base),('broad',arm),('ranged',arm)]:
                tab.append(dict(goal=g,subset=subgroup,scope=scope,**stats(rows,c,scope)))
    return tab
def main(src,out):
    chosen=json.loads((src/'selected.json').read_text())
    arm,=chosen['selected']
    fixed=index(load(src/'holdout.jsonl.xz'))
    sample={(x['id'],x['seed']):x for x in load(src/'samples.jsonl.xz')}
    assert len(sample)==600
    assert set(k for k in fixed if k[0]!='04400')=={k for k,v in sample.items() if v['r']==18}
    for k,x in fixed.items():
        assert x['seed'] in seeds(spec['holdout'])
        if x['goal']=='04400':
            assert list(x['rows'])==[base]+chosen['confirm'] and x['actual']=='04400' and x['allRanged']
        else:
            assert list(x['rows'])==[base,arm]
            s=sample[k]
            assert s['actual']==x['actual'] and x['allRanged']==(s['front']==0)
            for key,v in x['rows'][base].items():
                if key in s:assert v==s[key]
    test=[x for x in fixed.values() if x['goal']=='04400']
    drop=index(load(src/'drop.jsonl.xz'))
    assert set(drop)==set(index(test))
    for k,x in drop.items():
        assert x['rows'][base]==fixed[k]['rows'][base]
        assert list(x['rows'])==[base,'d0h2k15','d30h0k15','d30h2k0']
    assert len(test)==73
    save(out/'holdout.csv',[stats(test,c) for c in [base]+chosen['confirm']]+
        [stats(list(drop.values()),c) for c in ['d0h2k15','d30h0k15','d30h2k0']])
    save(out/'cross.csv',cross_rows(fixed,arm))
    runs=index(load(src/'campaign.jsonl.xz'))
    goals=['04400']+spec['goals']
    assert set(runs)=={(g,s) for g in goals for s in seeds(spec['holdout'])}
    for k,x in runs.items():
        assert list(x['rows'])==[base,arm]
        a,b=x['rows'].values()
        assert not a['active']
        assert a['rounds'][0]==b['rounds'][0]
        w=a['rounds'][1]
        assert b['active']==bool(w and w[1]==0)
        if not b['active']:assert a==b
        if k[0]=='04400':
            assert (k in fixed)==bool(w and w[0]=='04400')
        if k not in fixed:continue
        for c,v in x['rows'].items():
            row=v['rounds'][1]
            fx=fixed[k]
            r=fx['rows'][c if fx['allRanged'] else base]
            assert [row[j] for j in (0,2,3,4,5,7,8,9,10)]==[fx['actual'],r['win'],fx['life'],r['handAction'],fx['stars3'],r['damage'],r['taken'],r['heal'],r['t']],k
    save(out/'campaign.csv',[dict(goal=g,id=c,**summarize_runs([x for x in runs.values() if x['goal']==g],c))
                            for g in goals for c in (base,arm)])
def confirm(src,out):
    from math import sqrt
    first=json.loads((src/'selected.json').read_text())['selected'][0]
    other=json.loads((src/'multi-selected.json').read_text())['common']
    fresh=index(load(src/'fresh.jsonl.xz'))
    raw={(x['id'],x['seed']):x for x in load(src/'fresh-base.jsonl.xz')}
    assert set(raw)=={(g,s) for g in groups for s in seeds(second['fresh'])}
    assert set(fresh)=={k for k,v in raw.items() if v.get('exact')}
    for k,x in fresh.items():
        assert x['actual']==x['goal'] and x['allRanged']
        assert list(x['rows'])==list(dict.fromkeys([base,first,other]))
        for field,v in x['rows'][base].items():
            if field in raw[k]:assert raw[k][field]==v
    tab=[]
    for g in groups:
        rows=[x for x in fresh.values() if x['goal']==g]
        for c in dict.fromkeys([base,first,other]):
            z=stats(rows,c)
            n=z['n'];p=z['wins']/n;l=1.96
            center=(p+l*l/(2*n))/(1+l*l/n)
            err=l*sqrt(p*(1-p)/n+l*l/(4*n*n))/(1+l*l/n)
            tab.append(dict(goal=g,reach=sum(v['r']==18 for k,v in raw.items() if g==k[0]),**z,
                low95=round(max(0,center-err)*100,2),high95=round(min(1,center+err)*100,2)))
    save(out/'fresh.csv',tab)
if __name__=='__main__':
    src,out=map(Path,sys.argv[1:3])
    if len(sys.argv)==3 or sys.argv[3]=='main':main(src,out)
    if len(sys.argv)==3 or sys.argv[3]=='confirm':confirm(src,out)
