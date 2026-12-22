"""Independent tally from original archives. No simulation or imports from search code.
Usage: python3 -B recount.py <directory with archives and reports> [train|all]"""
import csv,hashlib,itertools,json,lzma,sys
from pathlib import Path
from fractions import Fraction as Q
if not __debug__:raise SystemExit('Run with assertions enabled')
data=Path(sys.argv[1])
mode=sys.argv[2] if len(sys.argv)>2 else 'all'
assert mode in ('train','all')
groups=('04400','02600','06200')
cross=('04220','04202','24200','flex')
A='d30h2k15p0-keep'
candidates={f'd{d}h{h}k{k}p{p}-{s}':(d,h,k,p,s)
            for d,h,k,p,s in itertools.product((20,30),(1,2),(15,30),(0,30,60),('keep','near'))}
assert len(candidates)==48
report={}
def field(row,key,num):
    assert abs(float(row[key])-float(num))<=.00000501,(row.get('id'),key,row[key],num)
def table(k):
    with (data/(k+'.csv')).open() as f:return list(csv.DictReader(f))
# game.mjs rng first draw. Expert policy answers the region's story with option 0.
def roll(seed,region,stream,n):
    mask=0xffffffff
    x=((seed^(region*1597334677)^(stream*3812015801))+0x6d2b79f5)&mask
    z=((x^(x>>15))*(x|1))&mask
    z^=(z+(z^(z>>7))*(z|61))&mask
    return ((z^(z>>14))*n)>>32
def rescue(seed,r):
    stage,local=divmod(r-1,20)
    return local==2+roll(seed,stage+1,8119,2) and (roll(seed,0,8118,3)+stage)%3==2
def collect(tag,ids):
    path=data/(tag+'.jsonl.xz')
    rows={}
    sample=groups if tag!='mixed' else cross
    window=range(74001,74101) if tag=='train' else range(75001,75031 if tag=='mixed' else 75101)
    battles=active=boss=late=cases=changed=rescues=0
    with lzma.open(path,'rt') as lines:
        for obj in map(json.loads,lines):
            key=obj['goal'],obj['seed']
            assert key not in rows
            rs=rows[key]=obj['rows']
            assert set(rs)==(ids if rs['live']['r']>=17 else {'live'})
            for arm,record in rs.items():
                cases+=1
                waves=record['w']
                assert len(waves)==max(record['r']-16,0)
                assert record['r']<=(19 if tag=='train' else 60)
                if not waves:continue
                assert record['clear']==(record['r']==60 and waves[-1][2])
                life=rs['live']['w'][0][4]
                for r,w in enumerate(waves,17):
                    assert w[0]==r and w[4]==life and len(w)==30
                    life-=int(not w[2])
                    if w[2] and life<3 and rescue(key[1],r):
                        life+=1;rescues+=1
                    assert bool(w[27])==(r%5==0)
                    enabled=arm!='live' and r%5!=0 and w[20]==0 and sum(map(int,w[1]))==8
                    if arm=='A18':enabled &= (r==18)
                    if r>19:enabled &= arm.endswith('-late')
                    assert w[21]==int(enabled)
                    assert not w[22] or (enabled and ('-near' in arm or arm=='A-back'))
                    assert 0<=w[16]<=w[12] and 0<=w[10]<=w[11]
                    battles+=1;active+=enabled;boss+=w[27];late+=enabled and r>19
                assert life==record['life']
                if record['r']<(19 if tag=='train' else 60):assert life==0
                if not any(w[21] for w in waves):assert record==rs['live']
                if arm.endswith('-late'):assert waves[:4]==rs[arm[:-5]]['w'][:4]
                if tag=='mixed' and record!=rs['live']:changed+=1
    assert set(rows)==set(itertools.product(sample,window))
    report[tag]=dict(sha256=hashlib.sha256(path.read_bytes()).hexdigest(),seedGoals=len(rows),
                     cases=cases,battles=battles,active=active,boss=boss,activeBoss=0,late=late,storyHearts=rescues)
    if tag=='mixed':report[tag]['nonidentical']=changed
    return {(g,a):[rows[g,s].get(a,rows[g,s]['live']) for s in window] for g in sample for a in ids}
def tally(rs):
    ws=[w for row in rs for w in row['w'] if w[0]<=19 and w[21]]
    n=len(ws)
    wins=sum(w[2] for w in ws)
    pct=Q(100*wins,n)
    return dict(battles=n,win=wins,pct=pct,gap=max(0,abs(pct-50)-5),
                early=Q(100*sum(w[7]!=None and w[7]<=5 for w in ws),n),
                seconds=Q(sum(round(w[6]*20) for w in ws),20*n),
                reach20=sum(r['life']>0 for r in rs))
tr=collect('train',{'live','A18','A-back',*candidates})
historical=0
comparisons=0
with lzma.open(data.parent/'ranged18'/'fresh-campaign.jsonl.xz','rt') as old:
    for v in map(json.loads,old):
        for key,arm in [('live','d0h0k0'),('A18','d30h2k15')]:
            prev=v['rows'][arm]
            cur=tr[v['goal'],key][v['seed']-74001]
            assert min(19,prev['r'])==cur['r'] and (prev['r']>=20)==(cur['life']>0)
            historical+=1
            for w,prior in zip(cur['w'],prev['rounds'][:3]):
                assert [w[idx] for idx in (1,20,2,4,5,18,19,12,13,14,6)]==prior
                comparisons+=1
assert historical==600
report['historical']=dict(routes=historical,battles=comparisons)
ranked=table('ranking')
assert len(ranked)==len(candidates) and set(r['id'] for r in ranked)==set(candidates)
base={g:tally(tr[g,A]) for g in groups}
ordering=[]
for x in ranked:
    code=x['id']
    worst=penalty=duration=0
    failures=[]
    for g in groups:
        t=tally(tr[g,code]);b=base[g]
        for k,v in t.items():field(x,g+'_'+k,v)
        if t['reach20']+2<b['reach20']:failures.append(g+'-reach')
        if t['seconds']>b['seconds']+2:failures.append(g+'-seconds')
        if t['early']>b['early']+5:failures.append(g+'-early')
        worst=max(worst,t['gap'])
        penalty+=t['gap']+max(0,2*(t['seconds']-b['seconds']))
        duration+=t['seconds']
    d,h,k,p,pos=candidates[code]
    steps=(d!=30)+(h!=2)+(k!=15)+p//30+(pos!='keep')
    assert x['excluded'].split()==failures
    for k,v in dict(worst=worst,penalty=penalty,duration=duration,steps=steps).items():field(x,k,v)
    ordering.append((bool(failures),worst,penalty,duration,steps,code))
assert ordering==sorted(ordering)
selected=json.loads((data/'selected.json').read_text())
pick=ordering[0][-1]
checks=dict(pick=pick,candidates=len(ordering),viable=sum(not x[0] for x in ordering),
            inBand=sum(not (x[0] or x[1]) for x in ordering))
assert all(selected[k]==v for k,v in checks.items())
assert selected['train']==[74001,74100] and selected['source']=='0dbf41e6fe4ffca0ca5b9744ba6b88c83eef280c'
report['ranking']=checks
if mode=='all':
    d,h,k,p,pos=candidates[pick]
    common={'live',A,pick,pick+'-late'}
    opts=common|{'A18','A-back',A[:-4]+'near',pick.replace('p'+str(p)+'-','p0-'),
              pick.replace('h'+str(h),'h'+str(3-h)),pick.split('-')[0]+'-near',pick.split('-')[0]+'-keep'}
    full=collect('holdout',opts)|collect('mixed',common)
    campaign=table('campaign')
    assert set((r['goal'],r['id']) for r in campaign)==set(full) and len(campaign)==len(full)
    outcomes={}
    for x in campaign:
        g,a=x['goal'],x['id'];rs=full[g,a]
        wave=[w for r in rs for w in r['w'] if w[0]<=19 and w[20]==0 and sum(map(int,w[1]))==8]
        vals=dict(n=len(rs),peak=max(r['r'] for r in rs),clear=sum(r['clear'] for r in rs),
                  activeRuns=sum(any(w[21] for w in r['w']) for r in rs),activeBoss=0,
                  sweep=sum([w[2] for w in r['w'][:3]]==[True]*3 for r in rs),
                  battles=len(wave),wins=sum(w[2] for w in wave),active=sum(w[21] for w in wave),
                  early=sum(w[7] is not None and w[7]<=5 for w in wave),swaps=sum(w[22] for w in wave))
        if wave:
            vals.update(pct=100*vals['wins']/len(wave),seconds=sum(w[6] for w in wave)/len(wave))
        for key in [k for k in x if k.startswith('r') and k[1:].isdigit()]:
            j=int(key[1:]);arr=[r for r in rs if r['r']>=j]
            vals[key]=len(arr);vals['w'+str(j)]=sum(r['w'][j-17][2] for r in arr)
        for k,v in vals.items():field(x,k,v)
        if a in {pick,pick+'-late','live',A} and g in groups:
            outcomes[g+'-'+a]={k:vals[k] for k in ('battles','wins','sweep','r20','w20','r30','r60','clear')}
    waveRows=table('waves')
    lookup={(x['goal'],x['id'],int(x['r']),x['scope']):x for x in waveRows}
    assert len(lookup)==len(waveRows)
    for (g,a),rs in full.items():
        byScope={}
        for r in rs:
            for w in r['w']:
                for j in ([0,w[0]] if w[0]<=19 else [w[0]]):
                    for label,ok in [('all',True),('exact',w[1]==g),('ranged',w[20]==0 and sum(map(int,w[1]))==8),('loss',not w[2])]:
                        if ok:byScope.setdefault((g,a,j,label),[]).append(w)
        for key,ws in byScope.items():
            x=lookup.pop(key); n=len(ws)
            for name,col in dict(wins=2,active=21,swaps=22,frontHealers=23,healerFirst=24).items():
                field(x,name,sum(w[col] for w in ws))
            field(x,'battles',n);field(x,'early',sum(w[7] is not None and w[7]<=5 for w in ws))
            for name,col in dict(seconds=6,damage=12,taken=13,heal=14,offensivePriest=16,casts=17,stars3=18,rank=19,enemyLeft=25).items():
                field(x,name,sum(w[col] for w in ws)/n)
    assert not lookup
    report['waveRows']=len(waveRows)
    pairs=table('pairs')
    expected={(g,a,b) for g,a in full for gg,b in full if gg==g and a!=b}
    assert len(pairs)==len(expected) and {(r['goal'],r['base'],r['test'])for r in pairs}==expected
    for x in pairs:
        g,a,b=x['goal'],x['base'],x['test']
        both=list(zip(full[g,a],full[g,b]))
        for key in [k for k in x if k.startswith('gain')]:
            j=int(key[4:])
            for prefix,i in [('gain',0),('drop',1)]:
                field(x,prefix+str(j),sum(p[i]['r']<j<=p[1-i]['r'] for p in both))
            common2=[(l['w'][j-17][2],r['w'][j-17][2]) for l,r in both if l['r']>=j and r['r']>=j]
            field(x,'both'+str(j),len(common2))
            field(x,'flipWin'+str(j),common2.count((False,True)))
            field(x,'flipLoss'+str(j),common2.count((True,False)))
    report['campaignRows']=len(campaign);report['pairRows']=len(pairs);report['outcomes']=outcomes
    # Later 3-healer target diagnostic. This is a separate seed cohort, never pooled with the original grid.
    from statistics import median
    path=data/'confirm.jsonl.xz'
    with lzma.open(path,'rt') as f:confirm=sorted(map(json.loads,f),key=lambda x:x['seed'])
    assert [x['seed'] for x in confirm]==list(range(76001,76101))
    chart=table('confirm')
    assert {x['id'] for x in chart}=={'live',A,pick} and len(chart)==3
    arms={row['id']:[] for row in chart}
    for x in confirm:
        assert x['goal']=='02600' and x['target']==3
        records=x['rows']
        assert set(records)==(set(arms) if records['live']['r']>=17 else {'live'})
        for k in arms:
            r=records.get(k,records['live'])
            assert len(r['w'])==max(0,r['r']-16)
            assert r['clear']==(r['r']==60 and r['w'][-1][2])
            for j,w in enumerate(r['w'],17):
                assert w[0]==j and not w[22] and bool(w[27])==(j%5==0)
                assert w[21]==int(j<=19 and w[20]==0 and sum(map(int,w[1]))==8 and k!='live')
            arms[k].append(r)
    result={}
    for row in chart:
        k=row['id'];rs=arms[k]
        def wave(j,rs):
            return {idx:r['w'][j-17] for idx,r in enumerate(rs) if r['r']>=j}
        fields=dict(n=len(rs),sweep=sum([w[2] for w in r['w'][:3]]==[True]*3 for r in rs),clear=sum(r['clear'] for r in rs))
        for j in (17,18,19,20,21,23,25,30,40,50,60):fields['r'+str(j)]=len(wave(j,rs))
        for j in (17,18,19,20):
            rows=[w for w in wave(j,rs).values() if w[1]=='02600']
            values=dict(wins=sum(w[2] for w in rows),battles=len(rows),early=sum(w[7]!=None and w[7]<=5 for w in rows),
                        median=median(w[6] for w in rows),priestPct=100*sum(w[16] for w in rows)/sum(w[12] for w in rows),
                        heal=sum(w[14] for w in rows)/len(rows))
            fields.update({'exact'+str(j)+'_'+key:val for key,val in values.items()})
        before,after=wave(18,arms[A]),wave(18,rs)
        shared=before.keys()&after.keys()
        exact={s for s in shared if before[s][1]==after[s][1]=='02600'}
        fields.update(gain20=len(wave(20,rs).keys()-wave(20,arms[A]).keys()),
                      drop20=len(wave(20,arms[A]).keys()-wave(20,rs).keys()),
                      commonExact18=len(exact))
        for pair,subset in [(('flipWin18','flipLoss18'),shared),(('newWins','newLosses'),exact)]:
            delta=[int(after[s][2])-int(before[s][2]) for s in subset]
            fields[pair[0]]=delta.count(1);fields[pair[1]]=delta.count(-1)
        assert set(row)==set(fields)|{'id'}
        for key,value in fields.items():field(row,key,value)
        result[k]=dict(w18=sum(w[2] for w in after.values()),**{l:fields[l] for l in
            ('n','r18','exact18_wins','exact18_battles','r20','r30','r60','clear','gain20','drop20','newWins','newLosses')})
    report['confirm']=dict(sha256=hashlib.sha256(path.read_bytes()).hexdigest(),rows=len(confirm),
                           cases=sum(len(x['rows']) for x in confirm),battles=sum(len(v['w']) for x in confirm for v in x['rows'].values()),outcomes=result)
print(json.dumps(dict(status='PASS',**report),indent=2))
