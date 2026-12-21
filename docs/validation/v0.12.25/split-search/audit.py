"""P13 별·직업별 후보의 원자료 검산. 주 집계기, 게임 모듈에 의존하지 않는다."""
import json, csv, sys, itertools, statistics, zipfile, math
from pathlib import Path
from collections import Counter
if not __debug__: raise RuntimeError('검산은 -O 없이 실행')
policy=[m+'-'+p for m in ('easy','normal') for p in ('simple','regular','expert')]
builds=['six'+x for x in '01234']+['four'+a+b for a,b in itertools.combinations('01234',2)]+['mix'+x for x in '01234']
targets=dict(zip(policy,[(60,70),(80,90),(95,100),(0,5),(10,20),(35,50)]))
targets.update({'round-simple':(18,25),'round-regular':(35,45),'boss20':(35,45),'boss40':(35,45),'share':(20.3,20.3)})
bounds=[(8,26),(10,29),(11,31),(16,41)]
phases={'pre1':0,'post2':1,'pre2':1,'judge':3,'plague':4}
def close(a,b):
 assert math.isclose(a,b,rel_tol=1e-12,abs_tol=1e-10),(a,b)
def data(p):
 return list(map(json.loads,p.read_text().splitlines()))
def check_zip(folder):
 if folder.with_suffix('.zip').is_file():
  with zipfile.ZipFile(folder.with_suffix('.zip')) as z:
   names=[x for x in z.namelist() if not x.endswith('/')]
   assert len(names)==len(set(names))>0
   assert all(z.read(n)==(folder/n).read_bytes() for n in names)
   print('ZIP 대조',len(names))
def campaigns(runs,task,name,first,n):
 assert len(runs)==n and sorted(x['seed'] for x in runs)==list(range(first,first+n))
 mode,pol=task.split('-') if task in policy else ('normal','expert')
 last=60 if mode=='normal' else 30
 for x in runs:
  assert (x['name'],x['task'],x['mode'],x['policy'])==(name,task,mode,pol)
  assert 1<=x['r']<=last and x['win'] is (x['r']==last and last not in x['losses'])
  assert x['losses']==x['heartLosses']==sorted(set(x['losses']))
  assert all(1<=k<=x['r'] for k in x['losses'])
  assert x['win'] or x['r'] in x['losses']
  assert set(x['reversals'])<={rr for rr,hh in x['handActions'] if hh!='hold'}-set(x['losses'])
  if task in builds:
   assert [b[0] for b in x['boss']]==list(range(20,x['r']+1,20))
   assert all(0<=b[1]<=b[2] and 0<=b[3]<=b[2] for b in x['boss'])
   if task.startswith('six'):assert sorted(x['goal'])==list('00026') and x['goal'][int(task[-1])]=='6'
   if task.startswith('four'):assert x['goal']==''.join('4' if i in task else '0' for i in '01234')
   if task.startswith('mix'):assert x['goal']==''.join('0' if i in task else '2' for i in '01234')
 return {x['seed']:x for x in runs}
def metric(d):
 v={p:100*sum(x['win'] for x in d[p].values())/len(d[p]) for p in policy}
 for k in ['simple','regular']:
  v['round-'+k]=statistics.median(x['r'] for x in d['normal-'+k].values())
 for r in [20,40]:
  fought=[x for t in builds for x in d[t].values() if x['r']>=r]
  v['boss'+str(r)]=100*sum(r in x['heartLosses'] for x in fought)/len(fought)
 return v
def distance(v):
 return sum(max(0,targets[k][0]-x,x-targets[k][1])*(4 if k=='share' else 1) for k,x in v.items())
def flips(d,r):
 out={}
 for t in d:
  assert d[t].keys()==r[t].keys()
  winners=lambda dd:{s for s,x in dd[t].items() if x['win']}
  orig,new=winners(r),winners(d)
  out[t]=[len(orig-new),len(new-orig)]
 return out
def replay(rows):
 assert len(rows)==94 and len({x['seed'] for x in rows})==94
 sums={k:sum(int(x[k]) for x in rows) for k in ('priest','team','win','priest_hand_credit','team_hand_damage')}
 share=100*sums['priest']/sums['team']
 return share
def guards(rows,name,seeds):
 ix={(x['field'],x['seed'],x['g'],x['phase']):x for x in rows}
 assert len(rows)==len(ix) and set(ix)==set(itertools.product(['solo','packed','squad17','squad19'],seeds,range(4),phases))
 for (f,s,g,p),x in ix.items():
  lo,hi=bounds[g]
  assert x['name']==name and x['job']==phases[p]
  assert x['abs']==dict(pre1=lo-1,post2=lo,pre2=hi-1,judge=hi,plague=hi)[p]
  if f in ('solo','packed'):assert x['time']==60
 return ix
def risk(d,ref):
 assert d.keys()==ref.keys()
 drop=Counter()
 loss=[]
 gain=[]
 for key,x in d.items():
  f,s,g,p=key
  assert all(x[k]==ref[key][k] for k in ('job','abs','el','mark','rune'))
  if p=='pre1':
   assert {**x,'name':ref[key]['name']}==ref[key]
  if p not in ('post2','judge','plague'):continue
  if f.startswith('squad'):
   if x['win']<ref[key]['win']:loss.append(list(key))
   if x['win']>ref[key]['win']:gain.append(list(key))
  else:
   before=d[f,s,g,'pre1' if p=='post2' else 'pre2']
   drop[f+'-'+p]+=int(min(x[k]-before[k] for k in ['first','total'])<0)
 damage=lambda group:sum(x['total'] for k,x in group.items() if k[0]=='packed' and k[3]=='plague')
 a,b=damage(ref),damage(d)
 return dict(safe=not loss and not sum(drop.values()) and b>=a,flipped=loss,drops=dict(drop),plague=[a,b]),gain
# 사전 등록한 20조합의 별별 배율 및 실행 시드.
base=Path('docs/validation/v0.12.25/auto-search')
families=[([.56,.60],(.56,.26,.48)),([.56,.64],(.60,.26,.48)),([.60,.68],(.64,.26,.48)),([.60,.70],(.68,.24,.48)),([.64,.74],(.72,.22,.48)),([.64,.80],(.80,.20,.48)),([.64,.80],(.86,.20,.48)),([.56,.64],(.62,.28,.40)),([.60,.74],(.70,.26,.40)),([.68,.86],(.82,.22,.40))]
def params(a,b,c):
 return {'basic':a,'skill':b,'proc':c,'plaguePoison':.34}
grid={'current':{k:params(.34,.34,.34) for k in ('two','three')},'p13':{k:params(.86,.20,.48) for k in ('two','three')}}
for two,three in families:
 for b in two:grid[f's{len(grid)-1:02d}']={'two':params(b,.20,.48),'three':params(*three)}
assert len(grid)==22 and len(set(json.dumps(x,sort_keys=True) for x in grid.values()))==22
sets={'check':[33001,33002,33004,33006,33013,33014,33026,33029],
      'holdout':[41001,41002,41003,41004,41005,41006,41007,41024],
      'fresh':range(45001,45009),'new':range(53001,53017)}
def baseline(name,split):
 if split in ('check','replay'):
  archive,pre='training.zip','train'
 else:
  archive,pre='reserve.zip',split
 with zipfile.ZipFile(base/archive) as z:
  if split=='replay':
   return list(csv.DictReader(z.read(f'{pre}/{name}/replay.csv').decode().splitlines()))
  return [json.loads(x) for x in z.read(f'{pre}/{name}/{split}.jsonl').splitlines()]
def cross(name,ix,stage,seen):
 # 검증 전투는 직업 및 등급이 고정되어 있다. 계수가 같은 직업은 전투도 완전히 같아야 한다.
 for k,v in ix.items():
  stars='two' if k[-1] in ('pre2','post2') else 'three'
  cfg=tuple(grid[name][stars].values()) if k[-1]!='pre1' else ()
  key=(stage,cfg,k)
  record={**v,'name':'x'}
  assert seen.setdefault(key,record)==record,(name,key,v,seen[key])
def check_legacy():
 for stage in ['check','holdout','fresh']:
  seen={}
  for name in ['current','p13']:
   ix=guards(baseline(name,stage),name,sets[stage])
   if name=='current':ref=ix
   cross(name,ix,stage,seen)
   r,g=risk(ix,ref)
   print(stage,name,r['safe'],sum(r['drops'].values()),r['plague'],len(g))
   assert r['safe']==(name=='p13')
 for name in ['current','p13']:
  share=replay(baseline(name,'replay'))
  print('기존 점유율',name,share)
 with zipfile.ZipFile(base/'reserve.zip') as z:
  for name in ['current','p13']:
   d={t:campaigns(list(map(json.loads,z.read(f'holdout/{name}/{t}.jsonl').splitlines())),t,name,44001,100) for t in policy+builds}
   print('기존 원정 거리',name,distance(metric(d)))
def check_trace(t,d,n=100):
 assert len(t)==len(d)==n and sorted(x['seed'] for x in t)==sorted(d)
 for x in t:
  raw=d[x['seed']]
  for key in ['seed','name','win','r','life','losses','heartLosses','handActions','reversals','composition']:
   assert x[key]==raw[key],(x['name'],x['seed'],key)
  for field,r in [('at20',20),('at21',21),('at30',30),('final',30),('arranged',30),('alternatives',30)]:
   assert (x[field] is not None)==(x['r']>=r)
  assert x['win20']==((20 not in x['losses']) if x['r']>=20 else None)
  if x['r']<30: continue
  f=x['final']
  assert f['win']==x['win'] and f['hand']==dict(x['handActions']).get(30)
  assert bool(f['win'] and not f['beforeWin'])==(30 in x['reversals'])
  assert sum(raw['composition'])==x['at30']['count']
  for side in ['final','arranged']:
   battle=x[side]
   assert not battle['beforeWin'] or (battle['win'] and battle['hand'] is None)
   assert battle['timeout']==(not battle['win'] and battle['time']==60 and battle['left']>0)
   assert battle['left']==0 or battle['win'] or battle['timeout']
  if f['hand'] is not None:
   alts=x['alternatives']
   assert set(alts)|{f['hand']} in ({'guard','rage','break','hold'},{'raise','rage','break','hold'})
   assert alts.get('hold') is False
  else: assert x['alternatives']=={}
 reached=[x for x in t if x['r']==30]
 lost=[x for x in reached if not x['win']]
 wins=[x for x in reached if x['win']]
 print('30R 도달·완주',len(reached),len(wins),'20R 결과별 완주',[(cond,sum(x['win'] for x in t if x['win20']==cond),sum(x['win20']==cond for x in t)) for cond in (False,True)])
 print('30R 패배·전멸·시간초과·왕 생존',len(lost),sum(x['final']['left']==0 for x in lost),sum(x['final']['timeout'] for x in lost),sum(bool(x['final']['bossHpLeft']) for x in lost))
 print('손 이전 승,개입,역전',sum(x['final']['beforeWin'] for x in reached),Counter(x['final']['hand'] for x in reached),sum(30 in x['reversals'] for x in t))
 print('진형 원승,변경승,승→패,패→승',len(wins),sum(x['arranged']['win'] for x in reached),sum(not x['arranged']['win'] for x in wins),sum(x['arranged']['win'] for x in lost))
 print('대체 손 가능',sum(any(x['alternatives'].values()) for x in lost),'원패에서 승',Counter(k for x in lost for k,w in x['alternatives'].items() if w))
 for grp,title in [(wins,'승리'),(lost,'패배')]:
  if grp:
   print(title,'중앙값 20→30 준비',{k:[statistics.median(x[a][k] for x in grp) for a in ('at20','at21','at30')] for k in ['hp','atk','abs','stars3','melee','mastery']})
def details(d):
 allfixed=[r for t in builds for r in d[t].values()]
 simple=list(d['easy-simple'].values())
 wins=[x for x in simple if x['win']]
 aux={'composition-wins':sum(r['win'] for r in allfixed),'composition-count':len(allfixed),
      'byGroup':{t:[sum(r['win'] for r in d[t].values()),len(d[t])] for t in policy+builds},
      'simpleClear':{'count':len(wins),'maxLostOne':sum(len(r['losses'])<2 for r in wins),
                     'noReversal':sum(not r['reversals'] for r in wins),
                     'meanReversalsAll':sum(len(r['reversals']) for r in simple)/len(simple),
                     'meanReversalsWins':sum(len(r['reversals']) for r in wins)/len(wins) if wins else None}}
 for n in [20,40,60]:
  aux['boss'+str(n)]=[sum(n in r['heartLosses'] for r in allfixed),sum(r['r']>=n for r in allfixed)]
 return aux
def compare(stage,choice,expected,ranks,source):
 record=json.loads(source.read_bytes())
 assert (record['stage'],record['choice'],record['eligible'])==(stage,choice,expected[choice]['eligible'])
 observed={r['name']:r for r in record['reports']}
 assert len(observed)==len(expected)==len(record['reports']) and set(observed)==set(expected)
 if stage=='train':
  assert [r['name'] for r in record['reports'] if r['name'].startswith('s')]==ranks
 for name,q in expected.items():
  r=observed[name]
  assert r['params']==q['params'],name
  assert q['changes']==r['changes'] and q['vsP13']==r['vsP13']
  assert q['eligible']==r['safe']
  assert set(r['values'])==set(r['gaps'])==set(q['values'])
  for key,val in q['values'].items():
   close(val,r['values'][key])
   close(max(0,targets[key][0]-val,val-targets[key][1]),r['gaps'][key])
  close(q['score'],r['score'])
  for key,res in q['details'].items():
   if key=='fixed':
    for k,b in res.items(): close(r['details'][key][k],b)
   else: assert r['details'][key]==res,(name,key)
  assert set(q['checks'])==set(r['guards'])
  for key,res in q['checks'].items():
   g=r['guards'][key]
   for a,b in ((g,res),(g['vsP13'],res['vsP13'])):
    for k in ('flipped','gained'):assert sorted(a[k])==sorted(b[k]),(name,key,k)
    for k in ('safe','drops','plague','plagueReduced'): assert a[k]==b[k],(name,key,k)
 print(stage,'후보·점수·분모·전환·안전 판정·순위 대조 완료')
def examine(src):
 check_zip(src)
 plan=json.loads((src/'plan.json').read_bytes())
 stage=plan['stage']
 train=stage=='train'
 assert plan['train']==dict(first=51001,policy=20,composition=4)
 assert plan['holdout']==dict(first=52001,policy=100,composition=100)
 assert plan['newGuardSeeds']==list(sets['new'])
 assert plan['two']=={'skill':.2,'proc':.48} and plan['plaguePoison']==.34
 assert [(q['twoBasic'],tuple(q['three'])) for q in plan['families']]==families
 split=['check','holdout','fresh'] if train else ['new']
 tasks=set(policy+builds+split+(['replay'] if train else ['trace']))
 if not train:
  assert stage=='holdout' and plan['selected']=='s14' and plan['comparison']==['s13']
 names=list(grid) if train else ['current','p13',plan['selected'],*plan['comparison']]
 assert {x.name for x in (src/stage).iterdir()}==set(names)
 first,nb,nc=(51001,20,4) if train else (52001,100,100)
 seen={}; refs={}; runs={}; out={}
 replayseed=[x['seed'] for x in baseline('current','replay')]
 for name in names:
  group=src/stage/name
  assert {x.name for x in group.iterdir()}=={t+('.csv' if t=='replay' else '.jsonl') for t in tasks}
  d=runs[name]={t:campaigns(data(group/(t+'.jsonl')),t,name,first,nb if t in policy else nc) for t in policy+builds}
  v=metric(d)
  aux=details(d)
  if train:
   with (group/'replay.csv').open() as f: rows=list(csv.DictReader(f))
   assert [x['seed'] for x in rows]==replayseed
   if name in ['current','p13']: assert rows==baseline(name,'replay')
   v['share']=replay(rows)
   f=aux['fixed']={k:sum(int(x[k]) for x in rows) for k in ('priest','team','win','priest_hand_credit','team_hand_damage')}
   f['share']=v['share']
   f['noHandShare']=100*(f['priest']-f['priest_hand_credit'])/(f['team']-f['team_hand_damage'])
  else:
   print('후속',name)
   check_trace(data(group/'trace.jsonl'),d['easy-simple'])
   print('정책과 전투',v)
   for key in ('current','p13'):
    if key not in runs:continue
    changes=flips(d,runs[key])
    print('대조',key,'쉬움 승→패·패→승',changes['easy-simple'],'고정 20종 승→패·패→승',[sum(changes[t][i] for t in builds) for i in range(2)])
  checks={}
  for key in split:
   rows=data(group/(key+'.jsonl'))
   if train and name in ('current','p13'):assert rows==baseline(name,key)
   ix=guards(rows,name,sets[key])
   cross(name,ix,key,seen)
   ref=refs.setdefault(key,{})
   ref[name]=ix
   checks[key],gain=risk(ix,ref['current'])
   if not train and name!='current':
    p,g=risk(ix,ref['p13'])
    print('신규 전투',sum(checks[key]['drops'].values()),checks[key]['plague'],'현행 승→패·패→승',checks[key]['flipped'],len(gain),'P13 승→패·패→승',p['flipped'],len(g))
  eligible=all(x['safe'] for x in checks.values())
  out[name]=dict(params=grid[name], details=aux, score=distance(v), values=v,eligible=eligible,checks=checks,changes=flips(d,runs['current']))
  print(name,'통과' if eligible else '탈락',round(distance(v),5),'하락',sum(sum(k['drops'].values()) for k in checks.values()),'승→패',sum(len(k['flipped']) for k in checks.values()),'역병 감소',sum(k['plague'][0]>k['plague'][1] for k in checks.values()),'쉬움 단순',v['easy-simple'],'점유율',round(v.get('share',0),5))
 for n in names:
  out[n]['vsP13']=flips(runs[n],runs['p13'])
  for step,samples in refs.items():
   trial=samples[n]
   actual=out[n]['checks'][step]
   for ref in ('current','p13'):
    res,gain=risk(trial,samples[ref])
    res['gained']=gain
    res['plagueReduced']=sum(v['total']<samples[ref][k]['total'] for k,v in trial.items() if k[0]=='packed' and k[-1]=='plague')
    if ref=='current': actual.update(res)
    else:actual['vsP13']=res
 ranks=sorted([q for q in out if q.startswith('s')],key=lambda q:(not out[q]['eligible'],out[q]['score'],q))
 chosen=ranks[0] if train else plan['selected']
 if train:assert [n for n in ranks if out[n]['eligible']]==['s14','s13']
 print('선택',chosen,'통과',sum(out[n]['eligible'] for n in ranks),'원정',len(names)*(len(policy)*nb+len(builds)*nc),'고정 전투',sum(80*len(sets[s]) for s in split)*len(names))
 record=src.parent/(stage+'.json')
 if record.is_file():compare(stage,chosen,out,ranks,record)
 if not train and (src.parent/'easy.json').is_file():
  easy_audit(src,names,runs)
 return chosen,out
def paired(x,y):
 a=sum(i and not j for i,j in zip(x,y,strict=True))
 b=sum(j and not i for i,j in zip(x,y,strict=True))
 n=a+b
 p=sum(math.comb(n,i) for i in range(n+1) if min(i,n-i)<=min(a,b))/2**n
 return dict(count=len(x),lost=a,gained=b,p=p)
def easy_audit(src,names,runs):
 output=json.loads((src.parent/'easy.json').read_text())
 assert set(output)==set(names)
 for n in names:
  a=output[n]
  rows=sorted(data(src/'holdout'/n/'trace.jsonl'),key=lambda x:x['seed'])
  reached=[x for x in rows if x['r']==30]
  won=[x for x in reached if x['win']]
  lost=[x for x in reached if not x['win']]
  layout=[x['arranged']['win'] for x in reached]
  assert a['layoutChange']==paired([x['win'] for x in reached],layout)
  assert a['layoutSaved']==[x['seed'] for x in lost if x['arranged']['win']]
  assert a['layoutLost']==[x['seed'] for x in won if not x['arranged']['win']]
  assert a['anyAlternative']==[x['seed'] for x in lost if any(x['alternatives'].values())]
  assert a['unresolved']==[x['seed'] for x in lost if not x['arranged']['win'] and not any(x['alternatives'].values())]
  assert a['handSaved']==sum(30 in x['reversals'] for x in rows)
  for k,label in [('final','beforeHand'),('arranged','beforeHandArranged')]:
   assert a[label]==sum(x[k]['beforeWin'] for x in reached)
  assert a['alternativeWins']==dict(Counter(h for x in lost for h,v in x['alternatives'].items() if v))
  assert a['alternativesAvailable']==dict(Counter(h for x in lost for h in x['alternatives']))
  if 'replaceHand' in a:
   for option in ('guard','raise','rage','break'):
    branches={x['seed']:x['alternatives'][option] for x in reached if option in x['alternatives']}
    original=[x['win'] for x in reached if x['seed'] in branches]
    changes=paired(original,list(branches.values()))
    changes['winsTotal']=sum(branches.get(x['seed'],x['win']) for x in rows)
    assert changes==a['replaceHand'][option],(n,option)
   print('손 단일 대체',a['replaceHand'])
  for m in names:
   seq=lambda k:[r['win'] for _,r in sorted(runs[k]['easy-simple'].items())]
   assert a['paired'][m]==paired(seq(m),seq(n))
  for key,field in [('byStars3','stars3'),('byPriests','priests')]:
   counts=Counter(str(x['at30'][field]) for x in reached)
   wins=Counter(str(x['at30'][field]) for x in won)
   assert a[key]=={k:[wins[k],counts[k]] for k in counts}
  def med(values):
   valid=[x for x in values if x is not None]
   return statistics.median(valid) if valid else None
  def check_profile(result,group):
   assert result['n']==len(group) and result['wins']==sum(x['win'] for x in group)
   for f in ('at20','at21','at30'):
    records=[x[f] for x in group if x[f]]
    for k,v in result[f].items():
     assert v==(len(records) if k=='n' else med(x[k] for x in records))
  check_profile(a['all'],rows)
  check_profile(a['arrivals'],reached)
  for v in (True,False):
   check_profile(a['per20'][str(v)],[x for x in rows if x['win20']==v])
   check_profile(a['per20Reached'][str(v)],[x for x in reached if x['win20']==v])
  for label,group in [('win',won),('loss',lost),('layoutSavedDetail',[x for x in lost if x['arranged']['win']]),('layoutLostDetail',[x for x in won if not x['arranged']['win']])]:
   check_profile(a[label]['profile'],group)
   for out,dst in [('original','final'),('arranged','arranged')]:
    b=a[label][out]; g=[r[dst] for r in group]
    assert b['n']==len(g) and b['wins']==sum(x['win'] for x in g)
    assert b['wipe']==sum(not x['left'] and not x['win'] for x in g)
    assert b['timeout']==sum(x['timeout'] for x in g)
    assert b['bossAlive']==sum(x['bossHpLeft']>0 for x in g)
    assert b['frontWipe']==sum(x['frontLeft']==0 for x in g)
    for item in ['hand','firstCause']:assert b[item]==dict(Counter(x[item] or 'none' for x in g))
    for k,v in b['median'].items():assert v==med(x[k] for x in g)
  print(n,'쉬움 도달·진형·손·전투·성장 중앙값 검산 완료')
if __name__=='__main__':
 if len(sys.argv)<2:
  check_legacy()
 else:
  chosen=None
  for folder in sys.argv[1:]:
   src=Path(folder)
   winner,reports=examine(src)
   if chosen:assert chosen==winner,'영역 간 후보 변경'
   chosen=winner
