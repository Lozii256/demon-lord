"""Recount exact 18R/19R parties at unchanged battle starts."""
import sys,lzma,json
from pathlib import Path
from statistics import mean
sys.path.insert(0,'tools/balance-search/streak19')
from score import groups,dump
here=Path(__file__).resolve().parent
source,dest=map(Path,sys.argv[1:])
with lzma.open(here.parent.parent/'streak19/applied.jsonl.xz') as f:
    reference={(x['id'],x['seed'],w[0]):w for x in map(json.loads,f) if x['id'] in groups for w in x['rows']['guided']['w']
              if w[0] in (18,19) and w[8] and w[1]==x['id'].split('.')[0]}
with lzma.open(source/'pair.jsonl.xz') as f:
    rows=list(map(json.loads,f))
assert [(x['id'],x['seed'],x['r']) for x in rows]==sorted(reference)
with lzma.open(source/'screen.jsonl.xz') as f:
    protected={(x['seed'],w[0]):[w[i] for i in (2,4,6,13,14,16,17,18)]
               for x in map(json.loads,f) for w in x['rows']['--P']['w']
               if w[0] in (18,19) and w[1]=='02600'}
matched=0
for x in rows:
    if x['id']=='02600.3' and (x['seed'],x['r']) in protected:
        assert protected[x['seed'],x['r']]==x['result']['elf']
        matched+=1
    ref=reference[x['id'],x['seed'],x['r']]
    assert x['life']==ref[3] and x['hand']==ref[5] and x['roster']==ref[27]
    assert x['result']['base']==[ref[i] for i in (2,4,6,13,14,16,17,18)]
    for role in ('plain','damage','healer','elf'):
        assert sorted(x['slots'][role])==sorted(a[0] for a in x['roster'])
        w=x['result'][role]
        assert w[1]==x['life']-(not w[0]) and (not w[2] or x['hand']==100)
        for k in x['slots']:
            if x['slots'][role]==x['slots'][k]:assert w==x['result'][k]
assert matched==len(protected)==33
out=[]
for g in [*groups,'all']:
    for r in (18,19):
        results=[x['result']for x in rows if (x['id']==g or g=='all')and x['r']==r]
        if not results:continue
        for role in ('base','plain','elf','damage','healer'):
            vs=[v[role]for v in results]
            out.append(dict(group=g,r=r,role=role,n=len(vs),win=sum(w[0]for w in vs),
              gain=sum(v[role][0] and not v['base'][0]for v in results),
              drop=sum(v['base'][0] and not v[role][0]for v in results),
              early=sum(w[4]!=None and w[4]<=5 for w in vs),
              noKill=sum(not w[3]for w in vs),killed=mean(w[3]for w in vs),seconds=mean(w[5]for w in vs),
              damage=mean(w[6]for w in vs),heal=mean(w[7]for w in vs)))
dump(dest/'pair.csv',out)
print(len(rows),'paired states reproduced,',len(rows)*5,'direct fights')
