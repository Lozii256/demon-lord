"""Cross-check the growth ledger and matched post-kill observations against prior campaigns."""
from pathlib import Path
from collections import Counter,defaultdict
from statistics import mean,median
import csv,lzma,json,hashlib
if not __debug__:raise SystemExit('Assertions required')
D=Path('docs/validation/v0.12.25/growth26')
base=D.parent/'front-focus'
ranged=['02600.3','04400.2','06200.2']
mix=['04202.2','04220.2','24200.2','flex.2']
report={'status':'PASS','sha256':{},'tables':{}}
def items(where,name):
    p=where/(name+'.jsonl.xz')
    report['sha256'][p.name]=hashlib.sha256(p.read_bytes()).hexdigest()
    with lzma.open(p) as f:yield from map(json.loads,f)
def table(name):
    with (D/(name+'.csv')).open() as f:rs=list(csv.DictReader(f))
    report['tables'][name]=len(rs)
    return rs
def match(row,fields):
    for k,v in fields.items():
        if v is None:assert row[k]==''
        else:assert abs(float(row[k])-v)<.0000501,(k,v,row)
def group(g):return 'ranged' if g in ranged else 'mixed'
def med(values):
    xs=[i for i in values if i is not None]
    return median(xs) if xs else None
def avg(values):
    xs=list(values)
    return mean(xs) if xs else None
reference={}
for file,goals,lead in [('new',ranged,'A'),('mixed',mix,'L')]:
    for x in items(base,file):
        if x['id'] in goals:
            reference[x['id'],x['seed']]=x['rows'].get(lead,x['rows']['L'])
assert set(reference)=={(g,i) for g in ranged+mix for i in range(77001,77101 if g in ranged else 77031)}
need={(g,i,w[0]) for (g,i),x in reference.items() if g in ranged for w in x['w'] if w[44] and w[0] in [21,23,26]}
ledger=defaultdict(list);waves=defaultdict(dict)
todo=set(reference);nw=0
for x in items(D,'ledger'):
    g,i=x['id'],x['seed']
    todo.remove((g,i))
    r=reference[g,i]
    assert (x['last'],x['clear'])==(r['r'],r['clear'])
    assert [v['r'] for v in x['rounds']]==list(range(20,min(27,r['r'])+1))
    first=next((w[0] for w in r['w'] if w[18]),None)
    if x['first'] is None or x['first']>=17:assert first==x['first']
    for gc in (g,group(g)):ledger[gc].append(x)
    for v in x['rounds']:
        nw+=1;j=v['r'];w=r['w'][j-17]
        army,foes=v['army'],v['foes']
        assert len({a[0] for a in army})==len(army)==8
        assert ''.join(str(sum(a[1]==o for a in army)) for o in range(5))==w[1]==v['actual']
        assert all(a[13]==max(0,[26,29,31,41,50][a[2]]-a[6]) for a in army)
        assert all(a[8]==a[6] or a[3]==2 and 0<a[8]-a[6]<a[13] for a in army)
        assert v['win']==w[2] and v['life']==w[4] and v['hand']==w[5] and v['t']==w[6] and v['down']==w[7]
        assert v['kill']==w[8] and v['kills']==w[10] and len(foes)==w[11] and sum(u[4] for u in foes)==w[26]
        assert [sum(a[k] for a in army) for k in [14,16,15,9]]==[w[k] for k in [12,13,14,19]]
        assert w[18]==sum(a[3]==3 for a in army)
        stats={'levels':sum(a[8] for a in army),'abs':sum(a[6] for a in army),
               'rank':w[19],'stars3':w[18],'enemyHP':w[26],'enemyATK':sum(a[5] for a in foes),
               'hp':sum(a[11] for a in army),'frontHP':sum(a[11] for a in army if a[5] in [13,33]),
               'atk':sum(a[12] for a in army),'win':w[2]}
        for gc in (g,group(g)):waves[gc,j][g,i]=stats
assert not todo
report['ledger']={'starts':len(reference),'waves':nw,'allies':nw*8}
for row in table('ledger-first'):
    groupRows=ledger[row['group']]
    firsts=[x['first'] for x in groupRows if x['first'] is not None]
    match(row,dict(n=len(groupRows),first3=len(firsts),conditionalMedian=med(firsts),clear=sum(t['clear'] for t in groupRows)))
    for j in [20,21,22,23,24,25,26,27,30,60]:
        match(row,{f'firstBy{j}':sum(i<=j for i in firsts),f'firstAt{j}':firsts.count(j),f'reach{j}':sum(t['last']>=j for t in groupRows)})
for row in table('ledger-rounds'):
    ws=list(waves[row['group'],int(row['r'])].values())
    match(row,{k:mean(w[k] for w in ws) if k!='win' else sum(w[k] for w in ws) for k in ws[0]}|{'n':len(ws)})
for row in table('ledger-pairs'):
    a,b=[waves[row['group'],int(row[k])] for k in ['previous','current']]
    keys=a.keys()&b.keys()
    match(row,dict(pairs=len(keys),wins=sum(b[i]['win'] for i in keys),previousWins=sum(a[i]['win'] for i in keys),
      lossToWin=sum(b[i]['win']>a[i]['win'] for i in keys),winToLoss=sum(b[i]['win']<a[i]['win'] for i in keys)))
    for k in next(iter(a.values())):
        if k=='win' or not keys:continue
        x,y=[mean(w[i][k] for i in keys) for w in (a,b)]
        match(row,{k+'0':x,k+'1':y,k+'Pct':(y-x)*100/x if x else None})
obs=defaultdict(list);totals=Counter()
for x in items(D,'gap'):
    g,i=x['id'],x['seed']
    for k,t in x['tests'].items():
        j=int(k);need.remove((g,i,j));orig=reference[g,i]['w'][j-17]
        assert t['L']['v']==[orig[a] for a in (2,3,5,6,7,8,9,10,12,13,14,15)]+orig[30:]
        assert t['L']['kill']==t['G']['kill'] and t['L']['n']==0
        if not t['G']['n']:assert t['L']==t['G']
        for arm in ['L','G']:
            r=t[arm]
            totals['replays']+=1
            killed=r['kill']
            if killed is not None:
                assert sorted(a['pos'] for a in r['front'])==[13,33]
                assert killed<=r['end']<=killed+60
                for u,v in zip(r['front'],t['L']['front']):
                    assert u['at']==v['at'] and u['id']==v['id']
                    assert all(killed<tick<=r['end'] for tick,n,_ in u['events'])
                    assert u['at'][0]+u['other']+sum(n for tick,n,_ in u['events'])==u['last'][0]
                    assert u['last'][2]-u['at'][2]==sum(-n for _,n,_ in u['events'] if n<0)
                    totals['defenders']+=1;totals['hpEvents']+=len(u['events'])
            else:assert not (r['front'] or r['n'])
            for gc,z in [(g,j),(g,0),('all',j),('all',0)]:obs[gc,z,arm].append((r,orig[2]))
for row in table('gap'):
    rs=obs[row['group'],int(row['r']),row['arm']]
    match(row,dict(battles=len(rs),wins=sum(t['v'][0] for t,w in rs),loss=sum(w>t['v'][0] for t,w in rs),
        gain=sum(w<t['v'][0] for t,w in rs),guard=sum(bool(t['n']) for t,w in rs),timeMed=med(t['v'][3] for t,w in rs),
        lead=sum(t['kill']!=None and (t['v'][4]==None or t['v'][4]>t['kill']/20) for t,w in rs)))
for row in table('gap-window'):
    rs=[r for r,_ in obs[row['group'],int(row['r']),row['arm']] if r['kill'] is not None]
    if row['phase']=='lead':rs=[r for r in rs if r['v'][4] is None or r['v'][4]>r['kill']/20]
    if row['result']!='all':rs=[r for r in rs if r['v'][0]==(row['result']=='win')]
    full=[r for r in rs if r['end']-r['kill']==60]
    units=[u for r in full for u in r['front'] if u['at'][0]>0]
    waits=[];hit=0;dead=0
    for u in units:
        taken=[i for i,n,_ in u['events'] if n<0]
        if not taken:continue
        hit+=1
        hp=[i for i,n,_ in u['events'] if n>0 and min(taken)<=i<u.get('down',99999)]
        if hp:waits.append((min(hp)-min(taken))/20)
        elif 'down' in u:dead+=1
    match(row,dict(n=len(rs),full3s=len(full),units=len(units),hit=hit,missed=hit-len(waits),
        waited=len(waits),waitMed=med(waits),deadBeforeHeal=dead,otherHP=sum(u['other'] for u in units)))
assert not need
report['gap']=dict(totals)
print(json.dumps(report,indent=2))
