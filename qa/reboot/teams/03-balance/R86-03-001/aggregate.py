import csv, gzip, json, pathlib, collections as C, statistics as S, hashlib, math
root=pathlib.Path(__file__).resolve().parent
raw=root/'results/raw'; out=root/'results'
orig={820001,920001,1220001,1320001}; held={6400001,6500001,6600001,6700001}
caps=[0,10,20,50,100]
def load(p):
 with gzip.open(p,'rt') as f:return json.load(f)
def save(name,cols,rows):
 with open(out/name,'w',encoding='utf-8',newline='') as f:
  w=csv.writer(f);w.writerow(cols);w.writerows(rows)
def rows(c,bl):
 for lo in sorted(bl):
  for start in [lo,lo+50]:
   for r in load(raw/f'{c}_{lo}_{start}.json.gz'):
    yield r
def k(r):return (r['seed'],r['policy'])
def digest(xs):return hashlib.sha256(json.dumps(xs,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()
def prefix(r):
 idx=next((i for i,t in enumerate(r['trace']) if t[0]==81),len(r['trace']))
 return r['trace'][:idx]
def first_info(r):
 idx={};nw={};retry=sorted(e['i'] for e in r['events'] if e['kind']=='retry');ix=0
 for i,t in enumerate(r['trace']):
  while ix<len(retry) and retry[ix]<=i:ix+=1
  idx.setdefault(t[0],t)
  if t[5] and t[0] not in nw:nw[t[0]]=ix
 return idx,nw,len(retry)
def wilson(k,n):
 if not n:return ('','')
 p=k/n; z=1.959963984540054; denom=1+z*z/n
 mid=(p+z*z/(2*n))/denom; delta=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/denom
 return (round(100*(mid-delta),3),round(100*(mid+delta),3))
# exact old verification
oldbase={}
for lo in sorted(orig):
 for r in load(root/f'v11/lab/raw/E18_{lo}.json.gz'):oldbase[k(r)]=r
oldlate={}
for gp in ['cal','valid']:
 for a,b,r in load(root/f'v11/lab/late/E18{gp}.json.gz'):
  if a==8 and b==16:oldlate[k(r)]=r
oldwins={k(r):r for r in load(root/'v11/lab/late/E18-full.json.gz')}
verified=0; exact_non=0; late=0; wins=0
for r in rows('L',orig):
 q=oldbase[k(r)]
 if q['best']<80:
  assert r==q,(k(r),'non80');exact_non+=1
 else:
  p=oldlate[k(r)]
  assert prefix(r)==prefix(q) and r['trace'][len(prefix(r)):]==p['trace'] and r['best']==p['best'],k(r)
  late+=1
 if r['best']==100:
  assert r==oldwins[k(r)],('win',k(r)); wins+=1
 verified+=1
assert (verified,exact_non,late,wins)==(800,769,31,13)
print('original verification',verified,exact_non,late,wins,flush=True)
# matched holdout results: assert candidate E18/L prefixes and all non80
e18={k(r): (r['best'],digest(prefix(r)),None if r['best']>=80 else digest(r)) for r in rows('E18',held)}
prefixed=fullsame=0
for r in rows('L',held):
 best,ph,whole=e18[k(r)];assert (best>=80)==(r['best']>=80);assert ph==digest(prefix(r)),k(r)
 prefixed+=1
 if whole is not None:assert whole==digest(r),k(r);fullsame+=1
assert prefixed==800
print('holdout prefix',prefixed,fullsame,flush=True)
summ=[]; floor_rows=[]; build_rows=[]; trial_rows=[]; caps_rows=[]; seed_meta={}; class_rows=[]
# per-case and policy stats; arrays initialized from observed floors
for group,case,blocks in [('original','L',orig),('holdout','D',held),('holdout','E18',held),('holdout','L',held)]:
 bypol=C.defaultdict(list); floor=C.defaultdict(C.Counter); builds=C.Counter(); classes=C.defaultdict(C.Counter)
 for r in rows(case,blocks):
  first,passed,restarts=first_info(r)
  assert r['best']==max(passed,default=0) and restarts<=100
  seed_meta[(group,case,*k(r))]=(r['best'],restarts)
  last=r['trace'][-1];build=(last[20] or '(none)','/'.join(map(str,r['gear'])),'/'.join(r['relics']) or '(none)','/'.join(last[23]))
  initial80=next((t for t in r['trace'] if t[0]==80 and t[5]),None)
  row=(r['seed'],r['policy'],r['best'],restarts,len(r['trace']),r['hearts'],r['reason'],str(last[14]),last[15],last[4],last[16],last[17],*build,passed.get(20,''),passed.get(80,''),passed.get(90,''),passed.get(100,''),digest(r['trace']))
  trial_rows.append((group,case,*row))
  for pol in ['all',r['policy']]:
   bypol[pol].append((r['best'],restarts,len(r['trace']),passed,first))
   for depth,success in [('all',True),('80',r['best']>=80),('90',r['best']>=90),('100',r['best']>=100)]:
    if success:
     for field,val in zip(['set','engraving_ids','relic_ids','paths'],build):builds[(pol,depth,field,val)]+=1
   for w,t in first.items():
    x=floor[(pol,w)];x['reach']+=1;x['first_win']+=t[5]
   for w,c in passed.items():
    floor[(pol,w)]['pass']+=1
    for cap in caps:
     if c<=cap:floor[(pol,w)][f'pass_{cap}']+=1
   for t in r['trace']:
    w=t[0];x=floor[(pol,w)];x['fights']+=1;x['wins']+=t[5];x['raw']+=t[15];x['effective']+=t[4];x['hits']+=t[17]
    for i,u in enumerate(['S','D','V','F']):
     x['direct_'+u]+=t[22][i]
     ck=classes[(pol,w,u,t[11][i],t[10][i],t[23][i] or 'base')]
     ck['appearances']+=1;ck['direct']+=t[22][i];ck['team_effective']+=t[4]
     if t[21]:ck['boss_merit']+=t[21][i];ck['boss_wins']+=1
 for pol,items in bypol.items():
  n=len(items);n80=sum(x[0]>=80 for x in items);n90=sum(x[0]>=90 for x in items);n100=sum(x[0]>=100 for x in items)
  c100=[x[1] for x in items if x[0]==100]
  bounds=wilson(n100,n)
  summ.append((group,case,pol,n,sum(x[2] for x in items),n80,n90,n100,sum(x[3].get(100,101)==0 for x in items),sum(x[4].get(100,[0,0,0,0,0,0])[5] for x in items),round(S.median(x[0] for x in items),2),S.median(c100) if c100 else '',*bounds))
  for w in range(1,101):
   x=floor[(pol,w)]
   floor_rows.append((group,case,pol,w,*[x[key] for key in ['reach','first_win','pass','fights','wins']],x['fights']-x['wins'],*[x[key] for key in ['raw','effective','hits','direct_S','direct_D','direct_V','direct_F']],*[x[f'pass_{c}'] for c in caps]))
   if w%10==0:
    for cap in caps:caps_rows.append((group,case,pol,w,cap,x[f'pass_{cap}'],n))
 for (pol,depth,field,val),n in sorted(builds.items()):build_rows.append((group,case,pol,depth,field,val,n))
 for (pol,w,u,star,plus,path),x in sorted(classes.items()):class_rows.append((group,case,pol,w,u,star,plus,path,*[x[key] for key in ['appearances','direct','team_effective','boss_merit','boss_wins']]))
 print('aggregated',group,case,[(x[2],x[4],x[5:8]) for x in summ if x[:2]==(group,case)],flush=True)
save('summary.csv','group case policy runs fights pass80 pass90 pass100 no_stage_restart100 first_fight_win100 median_best median_restarts_win100 ci95_low_pct ci95_high_pct'.split(),summ)
save('floors.csv','group case policy floor reached first_fight_win passed fights wins losses raw_damage effective_damage hits direct_S direct_D direct_V direct_F pass_0 pass_10 pass_20 pass_50 pass_100'.split(),floor_rows)
save('builds.csv','group case policy depth field value count'.split(),build_rows)
save('classes.csv','group case policy floor unit star0based plus path appearances direct_damage team_effective boss_merit boss_wins'.split(),class_rows)
save('restarts.csv','group case policy floor max_stage_restarts passes runs'.split(),caps_rows)
save('trials.csv','group case seed policy best restarts fights hearts reason last_dice last_raw last_effective last_peak last_hits last_set engraving_ids relic_ids paths restart_pass20 restart_pass80 restart_pass90 restart_pass100 trace_digest'.split(),trial_rows)
pairs=[]
for caseA,caseB in [('D','E18'),('E18','L'),('D','L')]:
 for pol in ['default','sorted']:
  for depth in [20,30,50,60,70,80,90,100]:
   a=[(seed_meta[('holdout',caseA,s,pol)][0]>=depth,seed_meta[('holdout',caseB,s,pol)][0]>=depth) for low in held for s in range(low,low+100)]
   pairs.append((caseA,caseB,pol,depth,*[a.count(x) for x in [(False,False),(False,True),(True,False),(True,True)]]))
save('paired.csv','baseline candidate policy floor neither gained lost both'.split(),pairs)
(out/'verification.json').write_text(json.dumps(dict(original_runs=verified,original_full_match_non80=exact_non,original_prefix_suffix_match=late,original_full_match_winners=wins,holdout_prefix_match=prefixed,holdout_full_match_non80=fullsame),indent=2)+'\n')
