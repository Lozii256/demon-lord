"""Independent checks for lives and 60R outcomes, plus the separately run S comparison."""
import csv,hashlib,json,lzma
from collections import defaultdict
from pathlib import Path
from statistics import mean
if not __debug__:raise SystemExit('Assertions required')
D=Path('docs/validation/v0.12.25/growth26')
summary={'status':'PASS','sha256':{},'tables':{}}
G=['04400.2','02600.3','06200.2']
baseline='g0d0h0N'
candidates=['g1d30h2'+f for f in 'NRB']
def hashed(name):
    p=D/name
    summary['sha256'][name]=hashlib.sha256(p.read_bytes()).hexdigest()
    return p
def check(name,expected,labels):
    with hashed(name+'.csv').open() as f:table=list(csv.DictReader(f))
    makekey=lambda row:tuple(str(row[k]) for k in labels)
    want={makekey(row):row for row in expected}
    assert len(want)==len(table)==len(expected)
    for row in table:
        r=want.pop(makekey(row))
        assert set(row)==set(r)
        for k,v in r.items():
            if type(v)==float:assert abs(float(row[k])-v)<.00000501
            else:assert row[k]==('' if v is None else str(v)),(row,k,v)
    assert not want
    summary['tables'][name]={'rows':len(table),'values':sum(map(len,table))}
def index(name):
    with lzma.open(hashed(name+'.jsonl.xz')) as f:
        allrows=[x for x in map(json.loads,f) if x['id'] in G]
    assert len(allrows)==300
    out={(x['id'],x['seed']):x for x in allrows}
    assert set(out)=={(g,i) for g in G for i in range(80001,80101)}
    return out
test=index('test')
precise=index('precise')
def path(key,lead,arm):
    options=test[key]['paths'][lead]
    base=options[baseline]
    if arm==baseline or base['r']<21:return base
    r=options[arm]
    return {**r,'w':base['w'][:4]+r['w']}
def lives():
    groups=defaultdict(list)
    final=[]
    for lead in ['L','A']:
        arms=[baseline,'g1d30h2B'] if lead=='L' else [baseline,'g0d30h2B',*candidates]
        for g,seed in test:
            for arm in arms:
                r=path((g,seed),lead,arm)
                lost=set()
                for w in r['w']:
                    j=w[0]
                    assert set(range(17,j)).issuperset(lost)
                    scopes=['all']
                    if not w[2]:scopes.append('loss')
                    if j==r['r'] and not r['clear']:
                        assert not w[2] and (w[4]==1 or j==60)
                        scopes.append('out')
                    if j==60:
                        assert r['life']==w[4]-(not w[2]) and r['clear']==w[2]
                        if not w[2] and r['life']:final.append([lead,arm,g,seed,w[4],r['life']])
                    for scope in scopes:groups[lead,arm,j,scope].append((w,lost.copy()))
                    if not w[2]:lost.add(j)
    rows=[]
    for (lead,arm,j,scope),seq in groups.items():
        ws=[w for w,hist in seq]
        rows.append(dict(lead=lead,arm=arm,r=j,scope=scope,n=len(seq),win=sum(w[2] for w in ws),
             noKill=sum(not w[10] for w in ws),noKillLoss=sum(not w[10] and not w[2] for w in ws),
             beforeKill=sum(w[7] is not None and (not w[10] or w[7]<w[8]) for w in ws),
             **{f'life{n}':sum(w[4]==n for w in ws) for n in [1,2,3]},
             **{f'lost{i}':sum(i in hist for w,hist in seq) if i<j else None for i in range(17,60)}))
    check('lives',rows,['lead','arm','r','scope'])
    summary['finalDefeatsWithLives']=sorted(final)
def verifyPrecise():
    pairs=[];shots=[]
    for g in [*G,'all']:
        members=[key for key in precise if key[0]==g or g=='all']
        s={k:precise[k]['row'] for k in members}
        for arm in candidates:
            ref={k:path(k,'A',arm) for k in members}
            change=[s[k]['r']-ref[k]['r'] for k in members]
            row=dict(group=g,reference=arm[-1],n=len(s),farther=sum(t>0 for t in change),shorter=sum(t<0 for t in change),tied=change.count(0))
            for j in [21,23,26,27,30,40,50,60,None]:
                name='clear' if not j else 'r'+str(j)
                a,b=[{k for k,v in t.items() if (v['r']>=j if j else v['clear'])} for t in (ref,s)]
                for label,part in [('Ref',a),('S',b),('Gain',b-a),('Lost',a-b)]:row[name+label]=len(part)
            for prefix,source in [('S',s),('Ref',ref)]:
                valid=[w for v in source.values() for w in v['w'] if w[0]>=21 and w[44]]
                row[prefix+'Waves']=len(valid);row[prefix+'Wins']=sum(w[2] for w in valid)
            pairs.append(row)
        comparable=[]
        events=[]
        for key,r in s.items():
            n=path(key,'A','g1d30h2N')
            trace=precise[key]['log']
            assert len(trace)==max(0,r['r']-20)
            assert r['w'][:4]==n['w'][:4]
            assert r['clear']==(r['r']==60 and r['w'][-1][2])
            if r['r']>=21:assert r['life']==r['w'][-1][4]-(not r['w'][-1][2])
            differ=False
            for ix,c in enumerate(trace,4):
                w=r['w'][ix]
                assert c['r']==w[0]==17+ix and bool(c['scope'])==bool(w[44]) and not w[40]
                if not w[44]:assert not c['shots']
                assert c['shots']==c['valid']+c['myth']+c['range']+c['taunt']+sum(c['lines'])
                assert not (c['protectedChanges'] or c['outside'])
                assert sum(c['byOrigin'])==c['changed']<=c['valid']
                if not differ:
                    a=n['w'][ix]
                    if c['changed']:
                        assert [w[i] for i in [0,1,4,18,19,20,27,*range(44,56)]]==[a[i] for i in [0,1,4,18,19,20,27,*range(44,56)]]
                        comparable.append((a,w))
                        differ=True
                    else:assert w==a
                events.append(c)
            if not differ:assert n==r
        times=[y[8]-x[8] for x,y in comparable if x[8] is not None and y[8] is not None]
        shots.append(dict(group=g,n=len(s),r21=sum(21<=r['r'] for r in s.values()),withChange=len(comparable),
             boss=sum(c['r']%5==0 for c in events),eligible=sum(c['scope'] for c in events),
             changedWaves=sum(c['changed']>0 for c in events),
             **{k:sum(c[k] for c in events) for k in ['shots','valid','changed','myth','taunt','range','protectedChanges','outside']},
             **{f'line{line}':sum(c['lines'][i] for c in events) for i,line in enumerate([4,5,6,8])},
             **{f'changedOrigin{i}':sum(c['byOrigin'][i] for c in events) for i in range(5)},
             firstN=sum(a[2] for a,b in comparable),firstS=sum(b[2] for a,b in comparable),
             firstGain=sum(b[2]>a[2] for a,b in comparable),firstLost=sum(b[2]<a[2] for a,b in comparable),
             firstHandDiff=sum(a[5]!=b[5] for a,b in comparable),bothKill=len(times),
             newKill=sum(not a[10] and bool(b[10]) for a,b in comparable),lostKill=sum(not b[10] and bool(a[10]) for a,b in comparable),
             faster=sum(x<0 for x in times),slower=sum(x>0 for x in times),deltaKillSec=mean(times) if times else None))
    check('precise',shots,['group']);check('precise.pairs',pairs,['group','reference'])
    summary['S']=shots[-1]
lives()
verifyPrecise()
print(json.dumps(summary,indent=2))
