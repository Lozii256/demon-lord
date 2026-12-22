"""Freeze the shortlist using the original two seed blocks exclusively."""
from pathlib import Path
import csv,json,lzma,sys
root,out=map(Path,sys.argv[1:])
plan=json.loads(Path(__file__).with_name('plan.json').read_text())
def read(name):
    return list(map(json.loads,lzma.open(root/(name+'-train.jsonl.xz'))))
def write(name,rows):
    with (out/name).open('w',newline='') as f:
        w=csv.DictWriter(f,list(rows[0]),lineterminator='\n')
        w.writeheader()
        w.writerows(rows)
def row(x,k):return x['rows'][x['same'].get(k,k)]
tr=read('trial')
scores=[]
for k in plan['core']+plan['optional']:
    vs=[row(x,k) for x in tr]
    waves=[v['w'][9] for v in vs if v['end']>=40]
    edits=sum(len(v['moves'])+len(v['skip'])+sum(t[2]!=t[4] for t in v['train'])+sum(t[-1] for t in v['keep']) for v in vs)
    scores.append(dict(arm=k,n40=len(waves),win=sum(w['win'] for w in waves),
       clear=sum(v['clear'] for v in vs),life=sum(w['after'] for w in waves),edits=edits))
b=scores[0]
for v in scores:v['eligible']=int(v['n40']>=b['n40'] and v['clear']>=b['clear'])
scores.sort(key=lambda v:(-v['eligible'],-v['win'],-v['clear'],-v['life'],v['edits'],v['arm']))
write('ranking.csv',scores)
ss=read('screen')
layouts=[]
for k in ss[0]['rows']:
    ws=[x['rows'][k] for x in ss]
    layouts.append(dict(arm=k,win=sum(w['win'] for w in ws),
       lost=sum(w['win']<x['rows']['base']['win'] for x,w in zip(ss,ws)),
       before=sum(w['before'] for w in ws),moves=sum(w['moves'] for w in ws)))
layouts.sort(key=lambda v:(-v['win'],v['lost'],-v['before'],v['moves'],v['arm']))
write('screen.csv',layouts)
best=scores[0]['arm']
cells=layouts[0]['arm']
test=list(dict.fromkeys(plan['core']+[best,'back','guard','match',cells,'save'+cells,'back'+cells]))
(out/'selection.json').write_text(json.dumps(dict(growth=best,formation=cells,test=test),indent=2)+'\n')
