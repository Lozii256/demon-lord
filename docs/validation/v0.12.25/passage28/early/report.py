"""Usage from repository root: python3 -B report.py INPUT OUTPUT [screen]."""
from pathlib import Path
import sys, json, lzma
from statistics import mean
sys.path.insert(0, 'tools/balance-search/streak19')
from score import summarize, loss, life, wave, dump, rescue
here = Path(__file__).resolve().parent
source, dest = map(Path,sys.argv[1:3])
cfg = json.loads((here/'plan.json').read_text())

def read(path):
    with lzma.open(path) as f:
        return list(map(json.loads,f))
ref = {x['seed']:x['rows']['guided'] for x in read(here.parent.parent/'streak19/applied.jsonl.xz') if x['id']==cfg['goal']}
assert sorted(ref)==list(range(84001,84101))
battles,metrics,pairs=[],[],[]

def tabulate(phase,arm,rows,base):
    vs=list(rows.values())
    old=summarize(list(base.values()))
    m=summarize(vs)
    gate=[k for k in ('r17','r18','r20','r25','clear') if m[k]<old[k]]
    if m['triple']>old['triple']: gate.append('triple')
    changed={k:sum(len(v.get('log',{}).get(k,[])) for v in vs) for k in ('job','feed','moves','advice')}
    record=dict(phase=phase,arm=arm,miss=' '.join(gate),wins1819=m['w18']+m['w19'],**m,**changed)
    metrics.append(record)
    for r in (17,18,19):
        for scope in ('all','02600'):
            subset=[v for v in vs if v['end']>=r and (scope=='all' or wave(v,r)[1]==scope)]
            if not subset: continue
            ws=[wave(v,r) for v in subset]
            def avg(i):return mean(w[i] for w in ws)
            roster=[w[27] for w in ws]
            def n(origin,fn):return sum(fn(u) for team in roster for u in team if u[2]==origin)
            race=[v['log']['race'][r-17] for v in subset if 'log' in v]
            battles.append(dict(phase=phase,arm=arm,r=r,scope=scope,starts=len(ws),wins=sum(w[2] for w in ws),
                  lives=avg(3),eliminated=sum(v['end']==r for v in subset),full=sum(w[5]==100 for w in ws),
                  used=sum(bool(w[6] and w[6]!='hold')for w in ws),early=sum(w[14]!=None and w[14]<=5 for w in ws),
                  noKill=sum(w[13]==0 for w in ws),kills=avg(13),time=avg(16),dmg=avg(17),heal=avg(18),taken=avg(19),
                  absorbed=avg(20),priestAtk=avg(21),hp=avg(22),attack=avg(23),enemyHP=avg(24),
                  elfDmgInclHand=mean(w[1][1]for w in race) if race else None,elf3=n(1,lambda u:u[4]==3),
                  physical=n(1,lambda u:u[5] in (1,3,4)),magic=n(1,lambda u:u[5] in (2,5,6)),
                  priest1=n(2,lambda u:u[4]==1),priestHeal=n(2,lambda u:u[5] in (2,5,6))))
    if arm!='---':
        for r in (17,18,19,20,25,30,60):
            xs=[(base[k],v)for k,v in rows.items()]
            joint=[(a,b) for a,b in xs if min(a['end'],b['end'])>=r]
            pairs.append(dict(phase=phase,arm=arm,r=r,common=len(joint),
              enterGain=sum(a['end']<r<=b['end']for a,b in xs),enterLoss=sum(b['end']<r<=a['end']for a,b in xs),
              lifeBefore=sum(life(a,r)for a,b in joint),lifeAfter=sum(life(b,r)for a,b in joint),
              flipWin=sum(loss(a,r)and not loss(b,r)for a,b in joint),flipLoss=sum(loss(b,r)and not loss(a,r)for a,b in joint)))
    return record

def assess(phase,arms):
    rows=read(source/(phase+'.jsonl.xz'))
    lo,hi=cfg[phase]
    assert [x['seed']for x in rows]==list(range(lo,hi+1))
    for x in rows:
        seed=x['seed']
        assert list(x['rows'])==arms
        if phase=='screen':
            assert {k:y for k,y in x['rows']['---'].items() if k!='log'}==ref[seed]
        a,b=(x['rows'][key] for key in ('---','--P'))
        assert (a['end'],a['life'],a['clear'])==(b['end'],b['life'],b['clear'])
        assert [w[:5] for w in a['w']]==[w[:5] for w in b['w']]
        bosses={}
        for arm,row in x['rows'].items():
            log=row['log']
            assert [w[0] for w in row['w']]==list(range(17,row['end']+1))
            assert [w[0] for w in log['race']]==list(range(17,min(19,row['end'])+1))
            assert row['clear']==(row['end']==60 and row['w'][-1][2])
            assert row['end']==60 or row['life']==0
            for k,flag in zip(('job','feed','moves'),'MTP'):
                assert flag in arm or not log[k]
            assert all(1<=e[0]<=19 for k in ('job','feed') for e in log[k])
            for i,w in enumerate(row['w']):
                r=w[0]
                assert len(w)==29 and w[18]==w[28] and 1<=w[3]<=3
                assert w[4]==w[3]-(not w[2])
                if i:
                    prev=row['w'][i-1]
                    assert w[3]-prev[4]==int(prev[2] and prev[4]<3 and rescue(seed,r-1))
                assert bool(w[25])==(r%5==0)
                if w[25]:assert not w[8] and not w[9] and bosses.setdefault(r,w[25])==w[25]
                if w[6]:assert w[5]==100 and not w[7]
                if r in log['moves']:
                    assert r in (18,19) and w[1]=='02600' and w[8]
                    for o,key in ((1,'elf'),(2,'priest')):
                        assert sorted(a[1]for a in w[27]if a[2]==o)==sorted(cfg[key])
                if 'M' in arm and r<=19:
                    assert all(a[5] in (0,2,5,6) for a in w[27] if a[2]==1 and a[3]!=4)
    data={k:{x['seed']:x['rows'][k] for x in rows} for k in arms}
    return [tabulate(phase,k,vs,data['---'])for k,vs in data.items()]

tabulate('reference','---',ref,ref)
screen=assess('screen',cfg['order'])
def rank(m):
    return (bool(m['miss']),-m['wins1819'],-m['r20'],-m['hp20'],-m['r25'],m['streak'],3-m['arm'].count('-'),cfg['order'].index(m['arm']))
candidate=min(screen[1:],key=rank)
selected=dict(candidate=candidate['arm'],gateMiss=candidate['miss'],screenOrder=[m['arm']for m in sorted(screen,key=rank)])
print(selected)
if sys.argv[3:]!=['screen']:
    assert json.loads((source/'selection.json').read_text())==selected
    assess('holdout',['---',selected['candidate']])
(dest/'selection.json').write_text(json.dumps(selected,indent=2)+'\n')
for name,table in [('summary',metrics),('rounds',battles),('pairs',pairs)]:
    dump(dest/(name+'.csv'),table)
