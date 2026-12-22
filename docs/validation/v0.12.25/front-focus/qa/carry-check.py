"""Audit actual 18R alternatives continued to the end, independent of the research code.
Run at checkout root: python3 -B carry-check.py docs/validation/v0.12.25/front-focus
"""
import csv,json,hashlib,lzma,sys
from pathlib import Path
from collections import Counter,defaultdict
if not __debug__:raise SystemExit('Assertions required')
data=Path(sys.argv[1])
arms={'A','AF','AF2'}
goals={'02600.3','04400.2','06200.2'}
signals=Counter()
def get(stem):
    file=data/(stem+'.jsonl.xz')
    with lzma.open(file,'rt') as f:raw=list(map(json.loads,f))
    index={(x['id'],x['seed']):x for x in raw}
    assert len(raw)==300 and set(index)=={(g,s) for g in goals for s in range(78001,78101)}
    return index
def roll(seed,stage,token,n):
    mask=0xffffffff
    x=((seed^(stage*1597334677)^(token*3812015801))+0x6d2b79f5)&mask
    a=((x^(x>>15))*(x|1))&mask
    a^=(a+(a^(a>>7))*(a|61))&mask
    return ((a^(a>>14))*n)>>32
def story(seed,j):
    stage,local=divmod(j-1,20)
    return local==2+roll(seed,stage+1,8119,2) and (roll(seed,0,8118,3)+stage)%3==2
def verify(seed,k,row):
    waves=row['w']
    assert [w[0] for w in waves]==list(range(17,row['r']+1))
    assert row['clear']==(row['r']==60 and waves[-1][2])
    if not waves:
        assert row['life']==0
        return
    lives=waves[0][4]
    for w in waves:
        j=w[0]
        assert len(w)==45 and w[4]==lives and 1<=lives<=3
        assert bool(w[27])==(j%5==0)
        ok=j%5!=0 and w[20]==0 and sum(map(int,w[1]))==8
        assert w[44]==int(ok) and w[21]==int(ok and j<=19)
        assert not w[41] and (not w[40] or (ok and j==18 and k in ('AF','AF2')))
        assert 0<=w[31]<=w[30]<=w[13] and 0<=w[36]<=w[35]
        signals['bossBattles']+=w[27]
        signals['bossEffects']+=int(w[27] and any(w[t] for t in [21,40,41]))
        signals['battles']+=1
        signals['focusedRounds']+=int(w[40]>0)
        lives-=int(not w[2])
        if w[2] and lives<3 and story(seed,j):
            lives+=1
            signals['storyHearts']+=1
    assert lives==row['life'] and (row['r']==60 or lives==0)
ref=get('second')
raw=get('carry')
groups=defaultdict(dict)
for key,x in raw.items():
    g,seed=key
    base=ref[key]; rows=x['rows']
    expected=base['tests']
    assert set(rows)==(arms if expected else {'A'})
    assert (rows['A']['w'][1] if rows['A']['r']>=18 else None)==base['w']
    for k,r in rows.items():
        signals['paths']+=1
        assert r['w'][:1]==rows['A']['w'][:1]
        if expected:
            w=r['w'][1]
            assert [w[2],w[3],*w[5:11],*w[12:16],*w[30:]]==expected[k]
            signals['fixedMatched']+=1
        verify(seed,k,r)
    for label in (g,'all'):groups[label][key]=rows
remaining={(g,k) for g in groups for k in arms}
with (data/'carry.csv').open() as f:
    for entry in csv.DictReader(f):
        g,k=entry['group'],entry['arm'];remaining.remove((g,k))
        bucket=groups[g]
        rs={key:v.get(k,v['A']) for key,v in bucket.items()}
        out=dict(n=len(rs),eligible=sum('AF' in v for v in bucket.values()),peak=max(v['r'] for v in rs.values()),
                 clear=sum(v['clear'] for v in rs.values()))
        for j in (18,19,20,21,23,25,26,30,40,50,60):
            arr={key for key,r in rs.items() if r['r']>=j}
            out[f'r{j}']=len(arr)
            out[f'win{j}']=sum(rs[key]['w'][j-17][2] for key in arr)
            for refname in ('A','AF'):
                before={key for key,r in bucket.items() if r.get(refname,r['A'])['r']>=j}
                out[f'gain{j}vs{refname}']=len(arr-before)
                out[f'drop{j}vs{refname}']=len(before-arr)
        assert out=={p:int(v) for p,v in entry.items() if p not in ('group','arm')}
        signals['csvRows']+=1
        if g=='all':
            signals[k]={key:out[key] for key in
               ('r18','win18','r20','gain20vsA','drop20vsA','r21','r23','r26','r30','r40','r60','clear')}
assert not remaining and signals['paths']==744 and signals['fixedMatched']==666
print(json.dumps(dict(status='PASS',sha256=hashlib.sha256((data/'carry.jsonl.xz').read_bytes()).hexdigest(),**signals),indent=2))
