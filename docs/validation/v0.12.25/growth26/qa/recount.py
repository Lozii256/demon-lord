"""Independent reconstruction. Run at repository root using Python 3 and no -O."""
from pathlib import Path
from collections import defaultdict,Counter
from statistics import mean,median
from fractions import Fraction
from itertools import product,permutations
import csv,lzma,json,sys,hashlib
if not __debug__:raise SystemExit('Assertions required')
D=Path('docs/validation/v0.12.25/growth26')
UID='be8ac990dc9feb7d3e0d8486f88c5d272efe1ecf'
BASE='g0d0h0N'
G=['04400.2','02600.3','06200.2']
controls=['04220.2','04202.2','24200.2','flex.2']
grid={f'g{g}d{d}h{h}{f}':(g,d,h,f) for g,d,h,f in product([0,1],[0,30],[0,2],'NRB')}
summary={'status':'PASS','base':UID,'sha256':{},'tables':{},'archives':{}}
stats={}
def hashed(p):
    summary['sha256'][p.name]=hashlib.sha256(p.read_bytes()).hexdigest()
    return p
def rows(name):
    with lzma.open(hashed(D/(name+'.jsonl.xz'))) as src:return list(map(json.loads,src))
def data(name):
    return json.loads(hashed(D/(name+'.json')).read_text())
def checktable(name,expected,unordered=False,precision=5):
    with hashed(D/(name+'.csv')).open() as f:
        tab=list(csv.DictReader(f))
    assert len(tab)==len(expected),(name,len(tab),len(expected))
    if unordered:
        key=lambda r:tuple(str(r[k]) for k in unordered)
        expected.sort(key=key);tab.sort(key=key)
        assert len({key(r) for r in expected})==len(expected)
    for i,(out,e) in enumerate(zip(tab,expected)):
        assert set(out)==set(e),(name,set(out)^set(e))
        for k,v in e.items():
            if isinstance(v,(float,Fraction)):ok=abs(float(out[k])-v)<=.50001*10**-precision
            else:ok=out[k]==('' if v is None else str(v))
            assert ok,(name,i,k,out[k],v)
    summary['tables'][name]={'rows':len(tab),'values':sum(map(len,tab))}
# First RNG draw, as used by 0-node expert story option 0 in this build.
def roll(seed,region,channel,m):
    mask=(1<<32)-1
    v=((seed^(region*1597334677)^(channel*3812015801))+0x6d2b79f5)&mask
    a=((v^(v>>15))*(v|1))&mask
    a^=(a+(a^(a>>7))*(a|61))&mask
    return ((a^(a>>14))*m)>>32
def rescue(seed,r):
    stage,local=divmod(r-1,20)
    return local==2+roll(seed,stage+1,8119,2) and (roll(seed,0,8118,3)+stage)%3==2
def validate(r,x,lead,seed,stats):
    g,d,h,f=grid[x]
    expected=17 if x==BASE else 21
    ws=r['w']
    assert 1<=r['r']<=60 and [w[0] for w in ws]==list(range(expected,r['r']+1))
    assert r['clear']==(r['r']==60 and ws[-1][2])
    life=ws[0][4] if ws else 0
    for w in ws:
        j=w[0]
        assert 0<life==w[4]<=3 and len(w)==(45 if j<21 else 56)
        boss=j%5==0
        ok=not boss and not w[20] and sum(map(int,w[1]))==8
        assert w[27]==int(boss) and w[44]==int(ok) and w[21]==int(ok and j<=19 and lead=='A')
        assert (w[8] is None)==(w[10]==0) and (w[7] is None)==(w[42] is None)
        assert w[22]==0 and (w[3] or not w[2] or w[5])
        assert 0<=w[31]<=w[30]<=w[13] and 0<=w[33]<=w[13] and 0<=w[32]<=w[13]
        if w[8] is None:assert w[30]==w[13]
        if w[7] is None:assert w[32]==w[13]
        assert 0<=w[37]<=w[34] and 0<=w[38]<=w[35] and 0<=w[39]<=w[36]<=w[35]
        assert w[37]*w[39]>=w[38] and w[34]*w[36]>=w[35]
        if w[40]:assert ok and j>=21 and (f=='B' or (f=='R' and w[54]))
        if w[41]:assert ok and j>=21 and d==30
        if j>=21:
            assert 0<w[45]<=w[46]<=w[45]+w[47]//100 and w[48]==w[19] and w[51]==w[26]
            assert all(t>=0 for t in w[45:]) and w[53]+w[54]<=8
            if w[55]:assert g and not boss
            stats['battles']+=1;stats['eligible']+=ok;stats['boss']+=boss
            stats['bossChanges']+=int(boss and any(w[i] for i in [21,40,41,44,55]))
        life-=not w[2]
        if w[2] and life<3 and rescue(seed,j):
            life+=1
            stats['recoveries']+=1
    assert r['life']==life and (r['r']==60 or life==0)
    stats['settled']+=len(ws)
    return dict(end=r['r'],win=int(r['clear']),life=life,w={a[0]:a for a in ws if a[0]>=21})
def options(phase,lead,pick):
    if phase=='train':return set(grid)
    if lead=='L':return {BASE,pick}
    g,d,h,f=grid[pick]
    return {BASE}|{x for x,(i,j,k,l) in grid.items() if (j,k)==(d,h) and (g==i or f==l)}
def read(phase,pick=None):
    groups,a,b,leads={'train':(G,79001,79032,'A'),'mixed':(controls,80001,80030,'L'),
                      'test':(G+['02600.2'],80001,80100,'LA')}[phase]
    required=set(product(groups,range(a,b+1)))
    raw=rows(phase)
    totals=Counter(starts=0,paths=0,inputMiss=0,bossChanges=0)
    result=defaultdict(dict)
    for e in raw:
        group,seed=e['id'],e['seed']
        required.remove((group,seed))
        assert set(e['paths'])==set(leads)
        for lead,arms in e['paths'].items():
            totals['starts']+=1;totals['paths']+=len(arms)
            first=arms[BASE]
            missing=first['r']<21
            totals['inputMiss']+=missing
            keys=options(phase,lead,pick)
            assert set(arms)==({BASE} if missing else keys)
            check={x:validate(r,x,lead,seed,totals) for x,r in arms.items()}
            if not missing:
                assert len({r['w'][21][4] for r in check.values()})==1
                for x,r in check.items():
                    if x!=BASE and not any(w[44] or w[55] for w in r['w'].values()):assert r==check[BASE]
            result[lead,group][seed]={x:check.get(x,check[BASE]) for x in keys}
    assert not required
    summary['archives'][phase]={'rows':len(raw),**totals}
    stats[phase]={k:v for k,v in totals.items() if k not in ('settled','recoveries')}
    return result
def ranking(raw):
    by={}
    for k in grid:
        for group in G:
            routes=[s[k] for s in raw['A',group].values()]
            eligible=[w for r in routes for w in r['w'].values() if w[44]]
            by[k,group]={'n':len(routes),'clear':sum(s['win'] for s in routes),
                'ordinary':len(eligible),'ticks':round(sum(w[6] for w in eligible)*20),'wins':sum(w[2] for w in eligible),
                **{f'r{j}':sum(j in r['w'] for r in routes) for j in [23,27,30,40,60]}}
    def score(k):
        parts=[by[k,group] for group in G]
        sums={label:sum(r[label] for r in parts) for label in parts[0]}
        reason=[]
        for g in G:
            if by[BASE,g]['r30']-by[k,g]['r30']>2:reason.append(g+'-30')
        gap=0
        for g in G:
            p=Fraction(100*by[k,g]['clear'],by[k,g]['n'])
            if p>50:reason.append(g+'-high')
            if p<35:gap+=35-p
            elif p>50:gap+=p-50
        if Fraction(sums['wins'],sums['ordinary'])>Fraction(19,20):reason.append('too-easy')
        return {'arm':k,'gap':gap,'reject':' '.join(reason),'changes':sum(x!=y for x,y in zip(grid[k],grid[BASE])),
            'seconds':Fraction(sums.pop('ticks'),20*sums['ordinary']),**sums,
            **{g+'_'+name:v for g in G for name,v in by[k,g].items()}}
    ordered=sorted(map(score,grid),key=lambda r:(r['reject']!='',r['gap'],-r['r40'],-r['r30'],-r['r27'],r['changes'],r['seconds'],r['arm']))
    top=ordered[0]
    pick=top['arm']
    result=dict(base=UID,train=[79001,79032],pick=pick,arms=len(grid),eligible=sum(not x['reject'] for x in ordered),
               inBand=sum(not (x['reject'] or x['gap']) for x in ordered))
    assert result==data('selection')
    checktable('rank',ordered)
    summary['selection']=dict(**result,leaders={r['arm']:[r['clear'],r['r40'],r['r30'],r['r27']] for r in ordered[:3]},
                              zeroClear=sum(not r['clear'] for r in ordered))
    return pick
train=read('train')
pick=ranking(train)
if sys.argv[1:]==['train']:
    print(json.dumps(summary,indent=2));sys.exit(0)
def average(values):
    xs=[x for x in values if x is not None]
    return mean(xs) if xs else None
def pct(a,b):return 100*a/b if b else None
def clean(r):
    return (r['end'],r['life'],r['win'],[tuple(x for i,x in enumerate(w) if i not in [40,41,55]) for w in r['w'].values()])
def delta(items,gridcheck=False):
    if gridcheck:
        turns=[23,26,27,30,40,60]
        labels=['winGain','winDrop']
        fields=dict(star=18,level=46,rank=19,hp=49)
        info=dict(pairs=len(items))
    else:
        turns=[21,23,25,26,27,30,40,50,60]
        labels=['newWin','lostWin']
        fields=dict(stars3=18,level=46,rank=19,hp=49,atk=50)
        info=dict(n=len(items),changed=sum(clean(a)!=clean(b) for a,b in items),
                  clearGain=sum(a['win']<b['win'] for a,b in items),clearDrop=sum(a['win']>b['win'] for a,b in items))
    for j in turns:
        dest=str(j)
        a={i:x['w'][j] for i,(x,y) in enumerate(items) if j in x['w']}
        b={i:y['w'][j] for i,(x,y) in enumerate(items) if j in y['w']}
        same=set(a)&set(b)
        info['both'+dest]=len(same)
        info['gain'+dest]=len(set(b)-set(a))
        info['drop'+dest]=len(set(a)-set(b))
        info[labels[0]+dest]=sum(a[i][2]<b[i][2] for i in same)
        info[labels[1]+dest]=sum(a[i][2]>b[i][2] for i in same)
        if j in [21,23,26]:
            for k,index in fields.items():info['delta'+k+dest]=average(b[i][index]-a[i][index] for i in same)
    return info
def gridcomparisons():
    changes=defaultdict(list)
    for x,y in permutations(grid,2):
        diff=[(a,b) for a,b in zip(grid[x],grid[y]) if a!=b]
        if len(diff)==1:changes[diff[0]].append((x,y))
    rows=[]
    for diff,axis in {(0,1):'training',(0,30):'front',(0,2):'recovery',('N','R'):'limited',
                      ('N','B'):'broad',('R','B'):'limitedToBroad'}.items():
        comb=changes[diff]
        for g in [*G,'all']:
            joined=[(s[x],s[y]) for x,y in comb for target in G if g in ('all',target) for s in train['A',target].values()]
            rows.append(dict(axis=axis,group=g,configPairs=len(comb),**delta(joined,True)))
    checktable('factorial',rows,['group','axis'])
def frontline(ws):
    cols=list(zip(*ws))
    def nonzero(i):return sum(bool(x) for x in cols[i])
    def share(i,j):return pct(sum(cols[i]),sum(cols[j]))
    averages=dict(firstDown=7,firstKill=8,seconds=6,damage=12,taken=13,heal=14,alive=9,casts=17,stars3=18,
                  rank=19,front5=33,abs=45,level=46,bank=47,hp=49,atk=50,enemyHP=51,enemyATK=52,healers=53)
    return dict(n=len(ws),win=sum(cols[2]),preHand=sum(cols[3]),
                early=sum(t<=5 for t in cols[7] if t is not None),
                downFirst=sum(t is not None and (k is None or t<k) for t,k in zip(cols[7],cols[8])),
                noKill=cols[8].count(None),long40=sum(t>=40 for t in cols[6]),
                priestPct=share(16,12),any3=nonzero(18),topPct5=share(36,35),
                redirected=nonzero(40),guarded=nonzero(41),biasRolls=sum(cols[55]),
                **{k:average(cols[i]) for k,i in averages.items()})
def comparisons(groups):
    campaigns=[];rounds=[];paired=[];deltas={}
    for (lead,g),byseed in groups.items():
        keys=list(next(iter(byseed.values())))
        for x,y in permutations(keys,2):
            line=delta([(r[x],r[y]) for r in byseed.values()])
            paired.append(dict(lead=lead,group=g,reference=x,arm=y,**line))
            if x==BASE and y==pick:
                deltas[lead+'/'+g]={k:line[k] for k in ['changed','gain30','drop30','gain40','drop40','gain60','drop60','clearGain','clearDrop']}
        for x in keys:
            label=dict(lead=lead,group=g,arm=x)
            paths=[r[x] for r in byseed.values()]
            end=[r['end'] for r in paths]
            waves=[w for r in paths for w in r['w'].values()]
            ordinary=[w for w in waves if w[44]]
            n=len(ordinary);win=sum(w[2] for w in ordinary)
            c=dict(**label,n=len(paths),clear=sum(r['win'] for r in paths),peak=max(end),endMedian=median(end),
                   eligible=n,win=win,pct=pct(win,n),seconds=average(w[6] for w in ordinary),
                   long40=sum(w[6]>=40 for w in ordinary),guard=sum(w[41]>0 for w in ordinary),
                   aim=sum(w[40]>0 for w in ordinary),bias=sum(w[55] for w in waves))
            for j in [*range(21,31),35,40,45,50,55,60]:
                ws=[w for w in waves if w[0]==j]
                c['r'+str(j)]=sum(t>=j for t in end)
                c['w'+str(j)]=sum(w[2] for w in ws)
                c['out'+str(j)]=end.count(j)-(j==60)*c['clear']
                for scope,sub in [('all',ws),('exact',[w for w in ws if g.startswith(w[1]+'.')]),('ranged',[w for w in ws if w[44]])]:
                    if sub:rounds.append(dict(**label,r=j,scope=scope,**frontline(sub)))
            campaigns.append(c)
    checktable('campaign',campaigns,['lead','group','arm'])
    checktable('waves',rounds,['lead','group','arm','scope','r'])
    checktable('pairs',paired,['lead','group','arm','reference'])
    summary['deltas']=deltas
def matchaudit():
    # Verify full engine samples independently against the final compressed exports.
    audit=json.loads(Path(__file__).with_name('audit.json').read_text())
    assert audit['status']=='PASS' and audit['base']==UID
    for part,tests in audit['sample'].items():
        raw={(e['id'],e['seed']):e['paths'] for e in rows(part)}
        for g,seed,lead,arms in tests:
            ref=raw[g,seed][lead]
            record={k:ref[k] for k in [BASE]+arms}
            blob=json.dumps(record,separators=(',',':'),ensure_ascii=False).encode()
            assert audit['samples'][f'{part}/{g}/{seed}/{lead}']==hashlib.sha256(blob).hexdigest()
    for name,digest in audit['hashes'].items():
        assert digest==hashlib.sha256((Path('tools/balance-search/growth26')/name).read_bytes()).hexdigest()
    summary['matchedSamples']=len(audit['samples'])
if sys.argv[1:]==['archives']:
    for name in ['test','mixed']:read(name,pick)
else:
    gridcomparisons()
    comparisons({**read('test',pick),**read('mixed',pick)})
    assert stats==data('counts')
    matchaudit()
print(json.dumps(summary,indent=2))
