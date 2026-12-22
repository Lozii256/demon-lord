import sys,json
def rows(path):
 rows={r['id']:r for r in map(json.loads,open(path))}
 for k,r in rows.items():
  print(k,r['sha'][:8],r['errors'],r.get('stats'),len(r.get('samples',[])),len(set(hp for _,_,hp,*_ in r.get('samples',[]))),sum(s>0 for _,_,_,_,s,_ in r.get('samples',[])))
  assert not r['errors'] and r['stats'][:2]==r['expected']
  assert r['arrival']['boss']=='♛　'+r['boss']
  for t,name,hp,m,s,w in r['samples']:
   assert [hp,m,s] in r['reference'][max(0,t-1):t+2],(k,t,hp,m,s,r['reference'][max(0,t-1):t+2])
   assert name==r['arrival']['boss'] and abs(w-100*hp/m)<.001
  if not r['skip']:
   assert len(set(x[2] for x in r['samples']))>2
   if k=='ward':assert any(x[4]>0 for x in r['samples'])
  else:assert r['unchanged']
  for n in ['arrival','result','tab','replay','reload']:
   if n in r:assert all(v for _,v in r[n]['hits'])
 return rows
base=rows(sys.argv[1])
if len(sys.argv)>2:
 after=rows(sys.argv[2])
 assert base.keys()==after.keys()=={'play','fast','ward','skip'}
 for k in base:
  for field in ('stats','historyHash','reference','boss'):
   assert base[k][field]==after[k][field],(k,field)
 print('PASS')
