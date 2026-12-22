import json,sys
def rows(path):return sorted(map(json.loads,open(path)),key=lambda r:(r['r'],r['speed'],r['fx'],r['reduced']))
rows1=rows(sys.argv[1]);seen=set()
for r in rows1:
 print(r['sha'][:8],r['r'],r['speed'],r['fx'],r['reduced'],r['frames'],len(r['seen']),len(r['visible']),list(r['styles']),r['errors'],r['expected'],r['win'],r['t'],r['stale'])
 assert [r['win'],r['t']]==r['expected'] and not r['errors'] and not r['stale']
 if r['reduced'] or not r['fx']:assert not r['seen'] and not r['visible']
 else:assert r['visible']
 assert all(e[-1]=='none' for e in r['visible'])
 assert all(v[2]>0 for v in r['styles'].values())
 for a,t,k,g,shape in r['seen']:
  overrides={'support':'응급 치유|집중 치유|치료|치유의 물결|구원|성역|성채 기도','guard':'방벽|철벽|수호 깃발|수호 결계|정화 결계|황금 방벽|군단 성벽|호위|도발','spell':'화염 폭발|연쇄 폭발|황혼 구체|마력탄|암흑 폭풍|빙하 파동|연쇄 화염|저주|쇠약|심판|역병|종말의 불꽃'}
  assert shape==next((name for name,skills in overrides.items() if k in skills.split('|')),g),(k,g,shape)
  assert [a,t,k] in r['events'] and [a,g] in [u[:2] for u in r['units']],(a,t,k,g)
 seen.update(r['styles'])
if len(sys.argv)>2:
 rows0=rows(sys.argv[2])
 assert len(rows0)==len(rows1)==5 and len(seen)==6
 for a,b in zip(rows0,rows1):
  assert not a['errors'] and not a['seen']
  for key in ['r','speed','fx','reduced','life','history','win','t']:assert a[key]==b[key]
 print('PASS',*[sum(fn(r) for r in rows1) for fn in (lambda r:r['frames'],lambda r:len(r['seen']),lambda r:len(r['visible']))])
