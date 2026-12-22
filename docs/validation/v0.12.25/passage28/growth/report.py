"""Summarize original and held-out starts separately. Use actual composition at the wave."""
import csv,json,lzma,sys
from pathlib import Path
from statistics import mean

if not __debug__:raise SystemExit("Run without -O")
src,dest=map(Path,sys.argv[1:])
def read(path):
    with lzma.open(path) as f:return list(map(json.loads,f))
def write(name,rows):
    with (dest/(name+'.csv')).open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n')
        w.writeheader()
        w.writerows(rows)
key=lambda x:(x['id'],x['seed'])
original=read(Path(__file__).resolve().parents[2]/'streak19/applied.jsonl.xz')
trials=read(src/'trial.jsonl.xz')
repeat=read(src/'retention.jsonl.xz')
main=['04400.2','02600.3','06200.2']
ctl=['04220.2','04202.2','24200.2','flex.2']
old={key(x):x['rows']['guided'] for x in original}
assert len(old)==420
assert set(old)=={(g,i) for g in main+ctl for i in range(84001,84101 if g in main else 84031)}
D={key(t):t for t in trials}
K={key(t):t for t in repeat}
assert len(D)==len(trials) and len(K)==len(repeat)
assert set(D)=={k for k,b in old.items() if b['end']>=30 and k[0] in main}|{(g,i) for g in main for i in range(89001,89101)}
assert set(K)=={k for k,b in D.items() if b['baseline']['end']>=30}
assert len(set(k[1] for k in K if k[1]<85000))==3
def prior(y):
    fields={'r':0,'comp':1,'win':2,'life':3,'after':4,'hand':5,'use':6,'before':7,'stars':11,'rank':12,
            'kills':13,'early':14,'cause':15,'t':16,'dealt':17,'heal':18,'taken':19,'shield':20,'hp':22,'atk':23,'foeHP':24}
    return {'end':y['end'],'life':y['life'],'clear':y['clear'],'battles':[
        {name:w[j] for name,j in fields.items()} for w in y['w'] if w[0]>=30]}
for k,v in D.items():
    b=v['baseline']
    assert v['mode']==('original' if k in old else 'fresh')
    if k in old:
        y=prior(old[k])
        assert all(y[f]==b[f] for f in ('end','life','clear'))
        for w in y['battles']:
            z=b['battles'][w['r']-30]
            assert all(z[f]==value for f,value in w.items())
    different=[o for o in b['offers'] if o[2][0]!=o[3][0]]
    assert bool(different)==bool(v['focus'])
    t=K.get(k,{'candidate':None,'keep':[]})
    assert bool(t['keep'])==bool(t['candidate'])
    if t['keep']:
        for r,swap,card,n in t['keep']:
            assert 31<=r<=39 and r%5 and 1<=n<=3 and card[1] in [1,2] and card[2]!=4
    for x in [b,v['focus'],t['candidate']]:
        if x is None:continue
        assert x['before']==b['before'] and x['checkpoint']==b['checkpoint']
        assert len(x['battles'])==max(0,x['end']-29)
        assert all(31<=r<=39 and r%5 and to[1]==1 and to[3]==2 for r,card,fr,to in x['offers'])
        for r,w in enumerate(x['battles'],30):
            assert r==w['r'] and 1<=w['life']<=3 and w['after']==w['life']-(1-w['win'])
            assert w['front']==sum(a[5]<2 for a in w['actors'])
            assert w['stars']==sum(a[3]==3 for a in w['actors'])
            assert w['hp']==sum(a[6] for a in w['actors']) and w['atk']==sum(a[7] for a in w['actors'])
            if r<=b['end']:
                orig=b['battles'][r-30]
                assert w['enemy']==orig['enemy']
                if x is v['focus'] and r<different[0][0]:assert w==orig
                if x is t['candidate'] and r<t['keep'][0][0]:assert w==orig
        if x['battles']:
            assert x['life']==x['battles'][-1]['after']
            assert x['clear']==int(x['end']==60 and x['battles'][-1]['win'])
            assert x['end']==60 or x['life']==0

def outcome(k,arm):
    if k not in D:return prior(old[k])
    b=D[k]['baseline']
    if arm=='focus':return D[k]['focus'] or b
    if arm=='keep' and k in K:return K[k]['candidate'] or b
    return b
def summary(xs):
    stats={'starts':len(xs)}
    for r in (30,35,38,39,40,41,50,60):
        ws=[x['battles'][r-30] for x in xs if x['end']>=r]
        stats.update({'n'+str(r):len(ws),'w'+str(r):sum(w['win'] for w in ws),'life'+str(r):sum(w['life'] for w in ws)})
    stats['clears']=sum(x['clear'] for x in xs)
    return stats

def metric(ws):
    row={'count':len(ws),'wins':sum(w['win'] for w in ws),'life1':sum(w['life']==1 for w in ws),
         'early5':sum(w['early'] is not None and w['early']<=5 for w in ws),
         'noKill':sum(w['kills']==0 for w in ws),'use':sum(bool(w['use']) for w in ws)}
    row.update({j:round(mean(w[j] for w in ws),3) for j in ('stars','rank','hp','atk','foeHP','dealt','heal','taken','shield','kills','t')})
    return row
campaigns=[]; details=[]; waves=[]
for cohort,keys,ids in [('original',[k for k in old if k[0] in main],main),
                        ('fresh',[k for k in D if k not in old],main),
                        ('control',[k for k in old if k[0] in ctl],ctl)]:
    for arm in ['current'] if cohort=='control' else ['current','focus','keep']:
        for g in ['all',*ids]:
            subset=[outcome(k,arm) for k in keys if g=='all' or k[0]==g]
            campaigns.append(dict(cohort=cohort,goal=g,arm=arm,**summary(subset)))
        for r in range(30,41):
            ws=[w for k in keys for w in outcome(k,arm)['battles'] if w['r']==r]
            for group in ('all','elf_priest','other'):
                sub=[w for w in ws if group=='all' or (w['comp'] in ('04400','02600','06200'))==(group=='elf_priest')]
                if sub:waves.append(dict(cohort=cohort,arm=arm,round=r,party=group,**metric(sub)))
        if cohort=='control':continue
        for k in sorted(set(keys)&set(K)):
            y=outcome(k,arm)
            edits=0
            if arm=='focus':edits=sum(a[2][0]!=a[3][0] for a in y['offers'])
            if arm=='keep':edits=len(K[k]['keep'])
            for w in y['battles']:
                if w['r']<=40 or w['r']==y['end']:
                    details.append(dict(cohort=cohort,goal=k[0],seed=k[1],arm=arm,edits=edits,end=y['end'],clear=y['clear'],
                                        **{f:v for f,v in w.items() if f not in ('actors','byRace','enemy')}))
write('campaign',campaigns)
write('waves',waves)
write('cases',details)
print('Starts',len(old),len(trials),'30R pairs',len(K))
for c in campaigns:
    if c['goal']=='all':print(c['cohort'],c['arm'],*[c[f] for f in ['starts','n30','n40','w40','n60','clears']])

# Use only shared entrants to compare stats. Reload from the campaigns in memory.
paired=[]
for cohort in ('original','fresh'):
    for arm in ('focus','keep'):
        for r in (30,35,38,39,40,41,50,60):
            shared=[k for k in K if D[k]['mode']==cohort and
                    min(outcome(k,a)['end'] for a in ('current',arm))>=r]
            if not shared:continue
            for side in ('current',arm):
                rows=[outcome(k,side)['battles'][r-30] for k in shared]
                paired.append(dict(cohort=cohort,arm=arm,r=r,side=side,n=len(shared),
                    **{f:sum(w[f] for w in rows) for f in ('life','win','front','stars','elf3','rank','hp','atk','dealt','heal','shield','kills')}))
write('paired',paired)
