"""Compare only target-3 policies on 75001..75100 after ranking, in seed pairs."""
from pathlib import Path
from statistics import median
import csv,json,lzma,sys
with lzma.open(Path(__file__).with_name('priest-validation.jsonl.xz')) as f:
    a=[x for x in map(json.loads,f) if x['arm']=='d30h2k15' and x['target']==3]
b=list(map(json.loads,sys.stdin))
assert [x['seed'] for x in a]==[x['seed'] for x in b]==list(range(75001,75101))
def same(w):
    return [w[i] for i in (1,2,4,6,7,8,9,10,12,14,16,18,21)]
def old(w):
    atk=sum(u[3] for u in w['priests'] if u[0]!=4 and u[2] in (1,3,4))
    return [w[k] for k in ('actual','win','life','t','firstDown','firstKill','alive','enemyKilled','net','heal')]+[atk,w['stars3'],w['used']]
for x,y in zip(a,b):
    assert y['goal']=='02600' and y['target']==3 and y['model']=='d30h2k15p60-keep'
    assert [r for r in x['losses'] if r<17]==[r for r in y['losses'] if r<17]
    assert (x['r']>=17)==(y['r']>=17)
    assert [w[0] for w in y['w']]==list(range(17,y['r']+1))
    assert all(w[2]==(w[0] not in y['losses']) and not w[22] and (not w[21] or w[0]<=19) for w in y['w'])
    x['q']={int(r):old(w) for r,w in x['waves'].items()}
    y['q']={w[0]:same(w) for w in y['w']}
    for r,w in y['q'].items():
        if w[12]:
            assert x['q'][r][12]
            break
        if r in (17,18,19,20,21,30,40,60):assert x['q'][r]==w
    else:
        assert [x[k] for k in ('r','losses','life','win')]==[y[k] for k in ('r','losses','life','clear')]
out=csv.writer(sys.stdout,lineterminator='\n')
out.writerow('arm subset round reach wins gainReach lossReach gainWins lossWins dead5 avgAlive timeMed firstKillN firstKillMed killsPer10 healPS attackPct attackDPS teamDPS stars3'.split())
def avg(x):return round(x,3)
for name,group,other in [('A',a,b),('p60',b,a)]:
    for r in (17,18,19,20,21,23,25,29,30,40,60):
        entered=sum(x['r']>=r for x in group)
        won=sum(x['r']>=r and r not in x['losses'] for x in group)
        gained=sum(x['r']>=r>y['r'] for x,y in zip(group,other))
        lost=sum(y['r']>=r>x['r'] for x,y in zip(group,other))
        for subset in ('all','exact','paired'):
            if r not in (17,18,19,20,21,30,40,60) or not entered:
                if subset=='all':out.writerow([name,subset,r,entered,won,gained,lost]+['']*13)
                continue
            data=[(x['q'][r],y['q'].get(r)) for x,y in zip(group,other) if r in x['q']]
            if subset!='all':data=[(x,y) for x,y in data if x[0]=='02600']
            if subset=='paired':data=[(x,y) for x,y in data if y and y[0]=='02600']
            if not data:continue
            n=len(data)
            def total(i):return sum(x[i] for x,y in data)
            t=total(3)
            fk=[x[5] for x,y in data if x[5] is not None]
            row=[name,subset,r,n,total(1),gained if subset=='all' else '',lost if subset=='all' else '',
                 sum(x[1] and not y[1] for x,y in data) if subset=='paired' else '',
                 sum(y[1] and not x[1] for x,y in data) if subset=='paired' else '',
                 sum(x[4] is not None and x[4]<=5 for x,y in data),avg(total(6)/n),avg(median(x[3] for x,y in data)),
                 len(fk),avg(median(fk)) if fk else '',avg(10*total(7)/t),avg(total(9)/t),avg(100*total(10)/total(8)),
                 avg(total(10)/t),avg(total(8)/t),total(11)]
            assert len(row)==20
            out.writerow(row)
