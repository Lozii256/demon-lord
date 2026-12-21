"""Validate 20 x 100 actual campaigns and produce compact reproducible tables."""
import collections as C, csv, json, pathlib, statistics as S, sys
src,out=map(pathlib.Path,sys.argv[1:3]); out.mkdir(parents=True,exist_ok=True)
builds=['six'+str(a) for a in range(5)]+['four'+str(a)+str(b) for a in range(5) for b in range(a+1,5)]+['mix'+str(a) for a in range(5)]
rows=[json.loads(line) for file in sorted(src.glob('*.jsonl')) for line in file.open()]
groups=C.defaultdict(list)
for r in rows:
    assert r['mode']=='normal' and r['policy']=='expert' and not r['nodes'] and r['pact'] is None
    assert len(r['waves'])==r['r'] and r['r']<=60
    assert [w['r'] for w in r['waves']]==list(range(1,r['r']+1))
    assert r['losses']==[w['r'] for w in r['waves'] if not w['win']]
    assert r['reversals']==[w['r'] for w in r['waves'] if w['win'] and not w['before']]
    assert r['lossBefore']==len(r['losses'])+r['reversed']
    assert r['win']==(r['r']==60 and r['waves'][-1]['win'])
    assert r['goal']==r['waves'][-1]['goal'] and ''.join(map(str,r['composition']))==r['waves'][-1]['actual']
    for w in r['waves']:
        g=list(map(int,w['goal'])); a=list(map(int,w['actual']))
        assert sum(g)==8 and sum(a)<=8 and w['exact']==(g==a)
        assert w['coverage']==sum(min(x,y) for x,y in zip(g,a))
        if r['build'].startswith('six'): assert g[int(r['build'][-1])]==6 and sorted(g)==[0,0,0,2,6]
        elif r['build'].startswith('four'): assert g==[4 if str(i) in r['build'][-2:] else 0 for i in range(5)]
        else: assert g==[0 if i==int(r['build'][-1]) else 2 for i in range(5)]
    groups[r['build']].append(r)
assert sorted(groups)==sorted(builds),list(groups)
for k,v in groups.items(): assert sorted(r['seed'] for r in v)==list(range(1,101)),k
assert len(rows)==2000
def mean(seq): return round(S.mean(seq),3) if seq else None
def med(seq): return S.median(seq) if seq else None
def write(name,items):
    with (out/name).open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(items[0]))
        w.writeheader(); w.writerows(items)
summary=[]; waveRows=[]; lossRows=[]; finalRows=[]; raceRows=[]; campaignRows=[]
for k in builds:
    v=groups[k]; win=[r for r in v if r['win']]; fail=[r for r in v if not r['win']]
    final=[r['waves'][-1] for r in v]; ended=[r['waves'][-1] for r in fail]
    defeat=C.Counter(r['r'] for r in fail)
    eligible=[r for r in v if r['waves'][-1]['exact']]
    achieved=[r for r in v if any(w['exact'] for w in r['waves'])]
    s=dict(build=k,runs=len(v),wins=len(win),losses=len(fail),median_reached=med([r['r'] for r in v]),median_defeat=med([r['r'] for r in fail]),reached60=sum(r['r']==60 for r in v),
      exact_ever=len(achieved),exact_end=len(eligible),exact_end_wins=sum(r['win'] for r in eligible),coverage_end=mean([w['coverage'] for w in final]),
      first_exact_median=med([next(w['r'] for w in r['waves'] if w['exact']) for r in achieved]),heart0=sum(r['life']==0 for r in v),heart1=sum(r['life']==1 for r in v),heart2=sum(r['life']==2 for r in v),heart3=sum(r['life']==3 for r in v),
      hand_used=mean([r['spent'] for r in v]),hand_reversed=mean([r['reversed'] for r in v]),swaps=mean([r['swaps'] for r in v]),relic_bought=mean([r['bought'] for r in v]),dice_corrected=mean([r['used'] for r in v]),
      loss_top=';'.join(f'{r}:{n}' for r,n in sorted(defeat.items(),key=lambda x:(-x[1],x[0]))[:3]),
      loss_timeout=sum(w['t']>=60 for w in ended),loss_no_full_hand=sum(w['hand']<100 for w in ended),loss_hand_failed=sum(w['handAction'] not in (None,'hold') for w in ended),
      loss_all_front_down=sum(w['front']>0 and w['frontDown']==w['front'] for w in ended),loss_no_front=sum(w['front']==0 for w in ended),loss_boss_not_down=sum(w['bossDown'] is False for w in ended),
      loss_exact=sum(w['exact'] for w in ended),loss_avg_3star=mean([w['stars3'] for w in ended]),loss_avg_rare=mean([w['rare'] for w in ended]))
    summary.append(s)
    for r in v:
        ws=r['waves']
        campaignRows.append({**{a:r[a] for a in ('build','seed','r','win','life','goal','bought','used','swaps','spent','reversed','holds')},'actual':ws[-1]['actual'],'exact_end':ws[-1]['exact'],'first_exact':next((w['r'] for w in ws if w['exact']),None),'losses':';'.join(map(str,r['losses'])),'reversals':';'.join(map(str,r['reversals']))})
        if not r['win']:
            f=ws[-1]
            finalRows.append({'build':k,'seed':r['seed'],**{a:f[a] for a in ('r','actual','goal','exact','coverage','t','front','frontDown','down','firstDown','firstCause','stars3','rare','hp','foeHP','atk','damage','heal','taken','absorbed','enemyCount','enemyKilled','bossDown','life','hand','handAction','openingDamage','sealDamage')},'prior_losses':';'.join(map(str,r['losses'][:-1]))})
    for n in range(1,61):
        ws=[r['waves'][n-1] for r in v if r['r']>=n]; lost=[w for w in ws if not w['win']]
        if not ws: continue
        waveRows.append(dict(build=k,r=n,reached=len(ws),battle_losses=len(lost),terminal_losses=defeat[n],exact=sum(w['exact'] for w in ws),exact_losses=sum(w['exact'] for w in lost),coverage=mean([w['coverage'] for w in ws]),stars3=mean([w['stars3'] for w in ws]),rare=mean([w['rare'] for w in ws]),front=mean([w['front'] for w in ws]),hp=mean([w['hp'] for w in ws]),foe_hp=mean([w['foeHP'] for w in ws]),damage=mean([w['damage'] for w in ws]),heal=mean([w['heal'] for w in ws]),hand_ready=sum(w['hand']==100 for w in ws),hand_used=sum(w['handAction'] not in (None,'hold') for w in ws),reversed=sum(w['win'] and not w['before'] for w in ws),timeout_losses=sum(w['t']>=60 for w in lost),loss_front_all_down=sum(w['front']>0 and w['frontDown']==w['front'] for w in lost),loss_first_down_median=med([w['firstDown'] for w in lost if w['firstDown'] is not None]),loss_boss_alive=sum(w['bossDown'] is False for w in lost),loss_damage=mean([w['damage'] for w in lost]),loss_hybrid_coverage=mean([w['coverage'] for w in lost])))
        if n in (20,30,40,50,55,60):
            for o in range(5):
                for status,sub in [('win',[w for w in ws if w['win']]),('loss',lost)]:
                    b=[w['byRace'][o] for w in sub if w['byRace'][o]['n']>0]
                    if b: raceRows.append(dict(build=k,r=n,race=o,outcome=status,observations=len(b),**{a:mean([x[a]/x['n'] for x in b]) for a in ('damage','heal','taken','absorbed','links')}))
write('summary.csv',summary);write('waves.csv',waveRows);write('terminal-losses.csv',finalRows);write('campaigns.csv',campaignRows);write('race-contribution.csv',raceRows)
(out/'summary.json').write_text(json.dumps({'campaigns':len(rows),'wins':sum(r['win'] for r in rows),'builds':summary},ensure_ascii=False,indent=2))
for s in summary: print(s)
