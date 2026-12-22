"""Recount paired 4+4 campaigns. Run from repository root."""
import sys,json,lzma
from pathlib import Path
from statistics import mean
sys.path.insert(0,'tools/balance-search/streak19')
from score import summarize, dump, rescue, loss, wave, life
src,out=map(Path,sys.argv[1:])
with lzma.open(src/'four.jsonl.xz')as f:
    runs=list(map(json.loads,f))
assert [x['seed']for x in runs]==list(range(88001,88101))
arms=['base','protected']
for x in runs:
    assert list(x['rows'])==arms
    a,b=x['rows'].values()
    moves={r:(role,dict(slot))for r,role,slot in b['trace']['moves']}
    assert not a['trace']['moves'] and set(moves)<=set((18,19))
    if not moves:assert a==b
    else:
        r=min(moves)
        assert a['w'][:r-17]==b['w'][:r-17]
        pre=wave(a,r)
        post=wave(b,r)
        assert all(pre[k]==post[k] for k in (0,1,3,5,8,10,11,12,22,23,24))
        assert sorted((u[0],*u[2:])for u in pre[27])==sorted((u[0],*u[2:])for u in post[27])
    bosses={}
    for key,v in x['rows'].items():
        assert [w[0]for w in v['w']]==list(range(17,v['end']+1))
        assert v['clear']==(v['end']==60 and v['w'][-1][2])
        assert v['end']==60 or v['life']==0
        for r,unit,_ in v['trace']['training']:
            assert r<=19 and any(j[0]==r and j[1]==unit and j[2]==1 and j[6]==1 for j in v['jobs'])
        for i,w in enumerate(v['w']):
            r=w[0]
            assert 1<=w[3]<=3 and w[4]==w[3]-(not w[2])
            if i:
                prev=v['w'][i-1]
                assert w[3]-prev[4]==int(prev[2] and prev[4]<3 and rescue(x['seed'],r-1))
            if w[6]:assert w[5]==100 and not w[7]
            assert w[18]==w[28] and bool(w[25])==(r%5==0)
            if w[25]:assert bosses.setdefault(r,w[25])==w[25] and not w[8] and not w[9]
            if key=='protected':
                assert (r in moves)==bool(r in (18,19)and w[1]=='04400'and w[8])
                if r in moves:
                    role,slots=moves[r]
                    assert role==('healer' if r==18 else 'damage')
                    assert sorted(slots.values())==[1,10,11,20,21,30,31,41]
                    assert slots=={u[0]:u[1]for u in w[27]}
                    if role=='healer':
                        healers=[u for u in w[27] if u[2]==2 and u[5] in (2,5,6)]
                        assert sum(u[1] in (10,30)for u in healers)==min(2,len(healers))
summaries=[]
for key in arms:
    vs=[x['rows'][key]for x in runs]
    d=summarize(vs)
    for r in (18,19):
        xs=[wave(v,r)for v in vs if v['end']>=r and wave(v,r)[1]=='04400' and wave(v,r)[8]]
        d.update({f'exact{r}':len(xs),f'winExact{r}':sum(w[2]for w in xs),f'early{r}':sum(w[14]!=None and w[14]<=5 for w in xs),
            f'kills{r}':sum(w[13] for w in xs),f'avgDmg{r}':mean(w[17] for w in xs),f'avgHeal{r}':mean(w[18] for w in xs)})
    summaries.append(dict(arm=key,**d))
pairs=[]
for r in (17,18,19,20,25,26,30,40,60):
    xs=[tuple(x['rows'].values())for x in runs]
    joint=[(a,b)for a,b in xs if min(a['end'],b['end'])>=r]
    pairs.append(dict(r=r,common=len(joint),gain=sum(a['end']<r<=b['end']for a,b in xs),
        drop=sum(b['end']<r<=a['end']for a,b in xs),lifeA=sum(life(a,r)for a,b in joint),
        lifeB=sum(life(b,r)for a,b in joint),flipWin=sum(loss(a,r)and not loss(b,r)for a,b in joint),
        flipLoss=sum(loss(b,r)and not loss(a,r)for a,b in joint)))
dump(out/'four.csv',summaries)
dump(out/'four-pairs.csv',pairs)
print('100 campaign pairs verified')
