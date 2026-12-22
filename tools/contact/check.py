import json,sys,collections
def rows(p):return {r['id']:r for r in map(json.loads,open(p))}
before,after=map(rows,sys.argv[1:])
assert before.keys()==after.keys()=={'fast','ward','pause','skip','muted','noFX'}
counts=collections.Counter()
for key,r in after.items():
 b=before[key]
 assert not r['errors'] and not b['errors']
 assert r['stats'][:2]==r['expected'] and r['stats']==b['stats'] and r['historyHash']==b['historyHash']
 if key=='pause':assert r['paused']==r['held'] and r['paused'][1]>0 and r['paused'][1]<len(r['calls'])
 if key=='muted':assert r['all']==0
 if key=='skip':assert r['skipped'][1]==len(r['calls'])
 elif key!='muted':assert r['calls']
 # Fixture 93002 four12, k=8 casters by round from engine frames.
 heavy={3:[4,8],11:[]}[r['r']]
 for freq,prev,t,now,at,state in r['calls']:
  assert state=='running' and at<=now+.001
  def hz(kind,a,crit):return 925 if kind=='보호막 흡수' else 465 if crit else 183 if a in heavy else 290
  # #playTime has one decimal place; each tick is 50 ms. Match only the rendered frame.
  assert any(prev-1.001<=et<=t+1.001 and hz(kind,a,crit)==freq for et,kind,a,target,crit,src in r['events']),(key,prev,t,freq)
  counts[freq]+=1
 print(key,len(r['calls']),r['stats'])
assert set(counts)=={290,183,465,925}
print('PASS',sum(counts.values()),counts)
