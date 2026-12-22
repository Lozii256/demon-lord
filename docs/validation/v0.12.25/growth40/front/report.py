"""Recount the first melee supplement and both baselines, checking the 31R checkpoint."""
import csv,sys,json,lzma
from pathlib import Path

if not __debug__:raise SystemExit('Assertions required')
q=Path(__file__).resolve().parents[1]
src,dest=map(Path,sys.argv[1:3])
def load(f):
    with lzma.open(f) as fh: rows=list(map(json.loads,fh))
    d={(r['seed'],r['id']):r for r in rows}
    assert len(d)==len(rows)
    return d
def write(file,rows):
    with (dest/file).open('w',newline='') as out:
        w=csv.DictWriter(out,fieldnames=rows[0],lineterminator='\n')
        w.writeheader();w.writerows(rows)
def at(v,r):
    return v['w'][r-31] if v['end']>=r else {}
def check(v):
    assert [w['r'] for w in v['w']]==list(range(31,v['end']+1))
    assert v['clear']==int(v['end']==60 and v['w'][-1]['win'])
    for w in v['w']:
        assert bool(w['boss'])==(w['r']%5==0)
    if v['add']:
        a=v['add']
        assert 31<=a['r']<=39 and a['r']!=35 and not v['start']['melee']
        assert a['old'][2]<4 and a['old'][3]<3 and a['card'][2]>=v['min']
        assert a["old"][1]!=a["card"][1]
        assert a['budget']==a['lost']+a['exp'] and a['lost']>=0
        assert int(a['counts'][a['old'][1]])>=3
        assert all((z[0]>=a['r'] and z[0]<=39 and z[0]!=35) for z in v['kept'])
def compare(v,ref):
    assert v['start']['hash'][:24]==ref['checkpoint']
    assert [v[k] for k in ['end','clear','life']]==[ref[k] for k in ['end','clear','life']]
    assert len(v['w'])==len(ref['w'])
    for a,b in zip(v['w'],ref['w']):
        for k in 'r actual win life first hp atk hand action front stars kills heal shield taken foeHP'.split():assert a[k]==b[k],(k,a[k],b[k])
        assert a['dealt']==b['damage'] and a['seconds']==b['t']
        if a['boss']:assert a['boss'][:24]==b['boss']
def score(phase,k,pairs):
    vs=[a for b,a in pairs]
    added=[v['add'] for v in vs if v['add']]
    ws=[at(v,40) for v in vs if v['end']>=40]
    return dict(phase=phase,arm=k,n=len(vs),noFront31=sum(v['start']['melee']==0 for v in vs),
        recruited=len(added),defended=sum(bool(v['kept'])for v in vs),keptDecisions=sum(len(v['kept'])for v in vs),
        expLost=sum(a['lost']for a in added),bondLost=sum(a['kin'][1]<a['kin'][0] for a in added),
        skillTierLost=sum(a['tier'][1]<a['tier'][0]for a in added),
        r40=len(ws),front40=sum(w['front']>0 for w in ws),
        pure40=sum(w['actual'][0]=='0' and w['actual'][3:]=='00' for w in ws),
        target40=sum(at(v,40).get('actual')==v['goal'] for v in vs),
        early40=sum(w['first']!=None and w['first']<=5 for w in ws),win40=sum(w['win']for w in ws),
        gained40=sum(at(a,40).get('win',0)>at(b,40).get('win',0) for b,a in pairs),
        lost40=sum(at(a,40).get('win',0)<at(b,40).get('win',0) for b,a in pairs),
        r60=sum(v['end']==60 for v in vs),win60=sum(v['clear'] for v in vs),
        gained60=sum(a['clear']>b['clear'] for b,a in pairs),lost60=sum(a['clear']<b['clear']for b,a in pairs))
arms=['base','first','rare']
result=[];cases=[];pool={g:{k:[] for k in arms} for g in ('fresh','extra','allNew')}
for g,f in [('old','train'),('test','test'),('confirm','confirm'),('extraA','extraA'),('extraB','extraB')]:
    data=load(src/(g+'.jsonl.xz'))
    ref=load(q/('base-'+f+'.jsonl.xz'))
    assert data.keys()=={i for i,x in ref.items() if x['base']['end']>=31}
    pairs={k:[] for k in arms}
    for i,r in sorted(data.items()):
        b=r['rows']['base']
        compare(b,ref[i]['base'])
        for k in arms:
            v=r['rows'][r['same'].get(k,k)]
            v['goal']=r['id'].split('.')[0]
            check(v)
            assert v['start']==b['start']
            if k!='base':
                grade=0 if k=='first' else 2
                a=next((z for z in b['offers'] if z[2] and z[1][2]>=grade),None)
                assert bool(v['add'])==bool(a)
                if a:
                    assert [v['add']['r'],v['add']['card']]==a[:2]
                    assert v['add']['card'][2]>=grade
            for x,y in zip(b['w'],v['w']):
                assert x['boss']==y['boss']
                if not v['add'] or x['r']<v['add']['r']:assert x==y
            pairs[k].append((b,v))
            if g!='old':
                pool['extra' if g.startswith('extra') else 'fresh'][k].append((b,v))
                pool['allNew'][k].append((b,v))
            a=v['add'];w=at(v,40)
            cases.append(dict(phase=g,seed=i[0],goal=i[1],arm=k,source=r['same'].get(k,k),party31=v['start']['party'],
                melee31=v['start']['melee'],life31=v['start']['life'],offers=len(v['offers']),swapAt=a['r'] if a else '',
                oldOrigin=a['old'][1] if a else '',newOrigin=a['card'][1] if a else '',grade=a['card'][2] if a else '',
                lost=a['lost'] if a else '',tierBefore=a['tier'][0]if a else '',tierAfter=a['tier'][1]if a else '',
                defended=len(v['kept']),end=v['end'],win60=v['clear'],**{k+'40':w.get(k,'') for k in ('actual','front','win','hp','atk','hand','action','first','dealt','heal','taken')}))
    for k in arms:result.append(score(g,k,pairs[k]))
for g,rows in pool.items():
    for k in arms:result.append(score(g,k,rows[k]))
write('summary.csv',result)
write('cases.csv',cases)
