import json,sys,statistics as st
rows=list(map(json.loads,open(sys.argv[1])))
assert len(rows)==len({(x['seed'],x['pact'],x['focus']) for x in rows})==162
print('focus,pact,n,goal,stars,spec,R20,R25,R30,R40,win,maxR,front17,front18,front19')
for f in range(3):
 for p in ['all',*dict.fromkeys(x['pact'] for x in rows)]:
  g=[x for x in rows if x['focus']==f and p in ('all',x['pact'])]
  times=[[t for x in g for r,t,v in x['stages'] if r==i and t!=None] for i in [17,18,19]]
  print(f,p,len(g),*[sum(bool(x[k]) for x in g) for k in ['goal','stars','spec']],*[sum(x['r']>=r for x in g) for r in [20,25,30,40]],sum(x['win'] for x in g),max(x['r'] for x in g),*[st.median(t) if t else '-' for t in times],sep=',')
 if p:
  a=[x for x in rows if x['focus']==f]
  print(f,sum(x['r'] for x in a),[sum(x['r']>=i for x in a) for i in [17,18,19]], [sum(x['stages'][i-1][1]!=None for x in a if x['r']>=i) for i in [17,18,19]], [round(15-max(v for r,t,v in x['stages'] if v!=None),1) for x in a if x['stars'] and not x['spec']],file=sys.stderr)
