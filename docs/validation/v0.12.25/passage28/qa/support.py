"""Independent outcome checks for the separate early- and late-game cohorts."""
import csv,json,lzma
from pathlib import Path
if not __debug__:raise SystemExit('Enable assertions')
q=Path('docs/validation/v0.12.25/passage28')
def raw(path):return list(map(json.loads,lzma.open(path)))
def csvrows(path):return list(csv.DictReader(path.open()))
def key(x):return x['id'],x['seed']
old={key(x):x['rows']['guided'] for x in raw(q.parent/'streak19/applied.jsonl.xz')}
groups=('04400.2','02600.3','06200.2')
out={}
e=q/'early'
d={'reference':{'---':[v for (g,k),v in old.items() if g=='02600.3']}}
for name,lo,hi in [('screen',84001,84064),('holdout',88001,88100)]:
    runs=raw(e/(name+'.jsonl.xz'))
    assert sorted(x['seed'] for x in runs)==list(range(lo,hi+1))
    d[name]={k:[x['rows'][k] for x in runs] for k in runs[0]['rows']}
    for x in runs:
        if name=='screen':
            prior=old['02600.3',x['seed']]
            assert all(prior[k]==x['rows']['---'][k] for k in ('end','clear','life','jobs','w'))
        for v in x['rows'].values():
            assert v['clear']==(v['end']==60 and v['w'][-1][2]==1)
            for w in v['w']:assert w[4]==w[3]+w[2]-1
summary=csvrows(e/'summary.csv')
for row in summary:
    values=d[row['phase']][row['arm']]
    assert len(values)==int(row['n'])
    for r in (17,18,19,20,25,30,40,60):
        ws=[v['w'][r-17] for v in values if v['end']>=r]
        assert len(ws)==int(row['r'+str(r)]) and sum(w[2] for w in ws)==int(row['w'+str(r)])
    assert sum(v['clear'] for v in values)==int(row['clear'])
    losses=[sum(a[2]+b[2]==0 for a,b in zip(v['w'][:2],v['w'][1:3])) for v in values]
    assert sum(k>0 for k in losses)==int(row['streak']) and losses.count(2)==int(row['triple'])
paired=raw(e/'pair.jsonl.xz')
for x in paired:
    v=old[key(x)]['w'][x['r']-17]
    assert x['roster']==v[27] and x['result']['base']==[v[i] for i in [2,4,6,13,14,16,17,18]]
    for variant,result in x['result'].items():
        assert result[1]==x['life']+result[0]-1
out['early']={'summaryRows':len(summary),'pairedBattles':len(paired)}
for arm,values in d['holdout'].items():
    ws=[w for v in values for w in v['w'] if w[0] in (18,19) and w[1]=='02600']
    out['early'][arm]=dict(n=len(ws),wins=sum(w[2] for w in ws),early=sum(w[14] is not None and w[14]<=5 for w in ws),kills=sum(w[13] for w in ws))
g=q/'growth'
trials={key(x):x for x in raw(g/'trial.jsonl.xz')}
keep={key(x):x for x in raw(g/'retention.jsonl.xz')}
assert {i for i,v in trials.items() if v['baseline']['end']>=30}==keep.keys()
assert set(trials)=={(goal,k) for goal in groups for k in range(89001,89101)}|{i for i,r in old.items() if i[0] in groups and r['end']>=30}
table=csvrows(g/'campaign.csv')
out['growth']={'summaryRows':len(table),'entrants30':len(keep)}
for row in table:
    goal,arm,cohort=(row[x] for x in ('goal','arm','cohort'))
    if cohort=='fresh':keys=[i for i in trials if i[1]>=89001]
    else:keys=[i for i in old if (i[0] in groups)==(cohort=='original')]
    if goal!='all':keys=[i for i in keys if i[0]==goal]
    assert len(keys)==int(row['starts'])
    for r in (30,35,38,39,40,41,50,60):
        states=[]
        for i in keys:
            if i in trials:
                b=trials[i]['baseline'];alt=trials[i]['focus'] if arm=='focus' else keep[i]['candidate'] if i in keep and arm=='keep' else None
                v=alt or b
                assert v['before']==b['before'] and v['checkpoint']==b['checkpoint']
                if v['end']>=r:
                    w=v['battles'][r-30]
                    assert w['r']==r and w['after']==w['life']+w['win']-1
                    if r==60:assert w['win']==v['clear']
                    states.append((w['life'],w['win']))
            elif old[i]['end']>=r:
                w=old[i]['w'][r-17]
                states.append((w[3],w[2]))
        assert [len(states),sum(x[1] for x in states),sum(x[0] for x in states)]==[int(row[k+str(r)]) for k in ('n','w','life')]
    assert row['w60']==row['clears']
    if goal=='all':out['growth'][cohort+'-'+arm]=[int(row[k]) for k in ('n40','w40','clears')]
print(json.dumps(out,indent=2))
