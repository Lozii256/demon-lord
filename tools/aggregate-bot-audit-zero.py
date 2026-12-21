"""Run at repository root: python tools/aggregate-bot-audit-zero.py ARTIFACT_DIR OUTPUT_DIR [LOCAL_REPLAY_DIR]."""
import csv,json,statistics,collections,pathlib,sys
p=pathlib.Path(sys.argv[1])
rows=[json.loads(l) for f in p.glob('*.jsonl') for l in f.open()]
assert len(rows)==600,len(rows)
g=collections.defaultdict(list)
for x in rows:
    assert isinstance(x['win'],bool)
    assert x["nodes"]==[] and x["pact"] is None
    assert len(x["handActions"])==x["spent"]+x["holds"]
    if x["policy"]=="simple":assert x["bought"]==x["used"]==x["swaps"]==0
    assert x['fights']==x['r']
    assert x['lossBefore']==len(x['losses'])+x['reversed']
    assert x['reversed']==len(x['reversals'])
    assert not(set(x['losses'])&set(x['reversals']))
    assert all(1<=r<=x['r'] for r in x['losses']+x['reversals'])
    assert x['win'] or x['losses'][-1]==x['r']
    assert x['r']<=(30 if x['mode']=='easy' else 60)
    if x['win']:assert x['r']==(30 if x['mode']=='easy' else 60)
    assert x['life']>=0 and x['life']<=3
    g[x['mode'],x['policy']].append(x)
assert set(g)=={(m,p) for m in ['easy','normal'] for p in ['simple','regular','expert']}
out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
def csvout(name, rows):
    with (out/name).open('w', newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n');w.writeheader()
        for r in rows:
            w.writerow({k:json.dumps(v,ensure_ascii=False,separators=(',',':')) if isinstance(v,(list,dict)) else v for k,v in r.items()})
summary=[];waves=[];bands=[];expert=[]
for (mode,policy) in [(m,p) for m in ['easy','normal'] for p in ['simple','regular','expert']]:
    a=sorted(g[mode,policy],key=lambda x:x['seed']);assert [x['seed'] for x in a]==list(range(1,101))
    fail=[x for x in a if not x['win']];lose=collections.Counter(r for x in a for r in x['losses'])
    elim=collections.Counter(x['r'] for x in fail)
    life=collections.Counter(x['life'] for x in a)
    n=30 if mode=='easy' else 60
    reached=collections.Counter(r for x in a for r in range(1,x['r']+1))
    s=dict(mode=mode,policy=policy,runs=len(a),wins=len(a)-len(fail),clear_pct=round(100*(len(a)-len(fail))/len(a),2),defeats=len(fail),
           median_reached=statistics.median(x['r'] for x in a),median_defeat=statistics.median(x['r'] for x in fail) if fail else None,
           mean_reached=round(statistics.mean(x['r'] for x in a),2),reached_final=reached[n],
           life_0=life[0],life_1=life[1],life_2=life[2],life_3=life[3],loss_events=sum(lose.values()),
           hand_spent=sum(x['spent'] for x in a),hand_reversed=sum(x['reversed'] for x in a),
           relic_purchases=sum(x['bought'] for x in a),dice_corrections=sum(x['used'] for x in a),swaps=sum(x['swaps'] for x in a),
           top_eliminations=elim.most_common(6),top_losses=lose.most_common(6),
           top_loss_rates=sorted([(r,lose[r],reached[r],round(100*lose[r]/reached[r],1)) for r in lose],key=lambda x:(-x[-1],-x[1],x[0]))[:5])
    winning=[x for x in a if x['win']]
    s.update(hold_count=sum(x['holds'] for x in a),cleared_life_2_3=sum(x['life']>=2 for x in winning),clear_heart_loss_mean=round(statistics.mean(3-x['life'] for x in winning),2) if winning else None,clear_reversals_mean=round(statistics.mean(x['reversed'] for x in winning),2) if winning else None,hand_reversal_per_run=round(sum(x['reversed'] for x in a)/len(a),2),hand_reversal_ge1=sum(x['reversed']>=1 for x in a),clear_concentration=dict(collections.Counter(str(3-x['life']) for x in winning)))
    summary.append(s)
    for r in range(1,n+1):
        waves.append(dict(mode=mode,policy=policy,wave=r,reached=reached[r],wins=reached[r]-lose[r],losses=lose[r],eliminated=elim[r],loss_pct=round(100*lose[r]/reached[r],2) if reached[r] else None))
    groups=[(1,10),(11,20),(21,29),(30,30)] if mode=='easy' else [(1,10),(11,15),(16,20),(21,25),(26,30),(31,40),(41,50),(51,59),(60,60)]
    for lo,hi in groups:
        b_attempts=sum(reached[r] for r in range(lo,hi+1));b_loss=sum(lose[r] for r in range(lo,hi+1))
        bands.append(dict(mode=mode,policy=policy,start=lo,end=hi,entered=reached[lo],attempts=b_attempts,losses=b_loss,terminal_losses=sum(elim[r] for r in range(lo,hi+1)),loss_pct=round(100*b_loss/b_attempts,2) if b_attempts else None))
    if policy=='expert':
        for goal in sorted(set(x['goal'] for x in a)):
            b=[x for x in a if x['goal']==goal]
            expert.append(dict(mode=mode,goal=goal,runs=len(b),wins=sum(x['win'] for x in b),median=statistics.median(x['r'] for x in b),final_reached=sum(x['r']==n for x in b),completed_target=sum(x['goal']==''.join(map(str,x['composition'])) for x in b)))
# Check independent local replay for any completed rows.
remote={(x['policy'],x['mode'],x['seed']):x for x in rows}
loc=[json.loads(l) for f in pathlib.Path(sys.argv[3]).glob('*.jsonl') for l in f.open()] if len(sys.argv)>3 else []
for x in loc:assert x==remote[x['policy'],x['mode'],x['seed']],(x,remote[x['policy'],x['mode'],x['seed']])
csvout('campaigns.csv', sorted(rows,key=lambda x:(x['mode'],x['policy'],x['seed'])))
csvout('summary.csv',summary)
csvout('waves.csv',waves)
csvout('segments.csv',bands)
csvout('expert-builds.csv',expert)
(out/'summary.json').write_text(json.dumps(dict(summary=summary,segments=bands,expert=expert,local_replayed=len(loc)),ensure_ascii=False,indent=2)+'\n')
print(json.dumps(dict(summary=summary,segments=bands,expert=expert,local_replayed=len(loc)),ensure_ascii=False,indent=2))
