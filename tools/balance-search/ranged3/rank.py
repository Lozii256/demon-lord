"""Use only the training archive to select the candidate for replay."""
import csv
import json
import lzma
import sys
from fractions import Fraction as F
from itertools import product
from pathlib import Path

plan = json.loads(Path(__file__).with_name("plan.json").read_text())
A = "d30h2k15p0-keep"
AN = A.replace("keep","near")
groups = plan["groups"]
grid = {f"d{d}h{h}k{k}p{p}-{pos}": (d,h,k,p,pos)
        for d,h,k,p,pos in product(*(plan[k] for k in
        ("defense","recovery","elf","priest","placement")))}
def arms(phase, pick):
    if phase == "train":
        return {"live","A18","A-back",*grid}
    opts = {"live",A,pick,pick+"-late"}
    if phase == "mixed":
        return opts
    d,h,k,p,pos = grid[pick]
    return opts | {"A18","A-back",AN,pick.replace(f"p{p}-","p0-"),
                   pick.replace(f"h{h}",f"h{3-h}"),pick.split("-")[0]+"-keep",
                   pick.split("-")[0]+"-near"}

def read(path):
    with lzma.open(path,"rt") as f:
        return [json.loads(line) for line in f]

def load(src, phase, pick=None):
    ids = arms(phase,pick)
    lo,hi = plan[phase]
    data = {g:{} for g in (plan["controls"] if phase=="mixed" else groups)}
    for x in read(src/(phase+".jsonl.xz")):
        rows,g,i = x["rows"],x["goal"],x["seed"]
        assert i not in data[g] and lo<=i<=hi
        assert set(rows)==(ids if rows["live"]["r"]>=17 else {"live"})
        for k,r in rows.items():
            assert 0<r["r"]<=(19 if phase=="train" else 60)
            assert len(r["w"])==max(0,r["r"]-16) and (not r["clear"] or r["r"]==60)
            for j,w in enumerate(r["w"],17):
                assert j==w[0] and len(w)==30
                active = (k!="live" and ranged(w) and not w[27] and j%10!=0
                          and (j==18 if k=="A18" else j<=19 or k.endswith("-late")))
                assert w[21]==int(active) and (not w[22] or active)
            if k.endswith("-late"):
                assert r["w"][:4]==rows[pick]["w"][:4]
            if not any(w[21] for w in r["w"]):
                assert r==rows["live"]
        data[g][i] = rows
    assert all(len(v)==hi-lo+1 for v in data.values())
    return data

def ranged(w):
    return w[20]==0 and sum(map(int,w[1]))==8

def row(rows,k):
    return rows[k] if k in rows else rows["live"]  # only pre-17 exits after load()

def early(w):
    return w[7] is not None and w[7]<=5

def write(path, rows):
    with path.open("w",newline="") as f:
        out = csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator="\n")
        out.writeheader()
        for r in rows:
            out.writerow({k:round(float(x),5) if isinstance(x,(F,float)) else x for k,x in r.items()})

def measure(data,k):
    rs=[row(x,k) for x in data.values()]
    ws=[w for r in rs for w in r["w"] if ranged(w)]
    assert all(w[0]<=19 and not w[27] for w in ws)
    n=len(ws)
    win=sum(w[2] for w in ws)
    pct=F(100*win,n)
    lo,hi=plan["target"]
    return dict(battles=n,win=win,pct=pct,gap=max(lo-pct,0,pct-hi),
                seconds=sum(F(str(w[6])) for w in ws)/n,
                early=F(100*sum(map(early,ws)),n),
                reach20=sum(r["r"]==19 and r["life"]>0 for r in rs))

def score(src,dest):
    data=load(src,"train")
    base={g:measure(data[g],A) for g in groups}
    board=[]
    for k,(d,h,e,p,pos) in grid.items():
        stats={g:measure(data[g],k) for g in groups}
        fails=[]
        for g,u in stats.items():
            for name,diff,limit in [("reach",base[g]["reach20"]-u["reach20"],2),
                                    ("seconds",u["seconds"]-base[g]["seconds"],2),
                                    ("early",u["early"]-base[g]["early"],5)]:
                if diff>limit:
                    fails.append(g+"-"+name)
        board.append(dict(id=k,excluded=" ".join(fails),worst=max(u["gap"] for u in stats.values()),
            penalty=sum(u["gap"]+2*max(0,u["seconds"]-base[g]["seconds"]) for g,u in stats.items()),
            duration=sum(u["seconds"] for u in stats.values()),
            steps=(30-d)//10+(2-h)+(e-15)//15+p//30+int(pos=="near"),
            **{g+"_"+l:v for g,u in stats.items() for l,v in u.items()}))
    board.sort(key=lambda x:(bool(x["excluded"]),x["worst"],x["penalty"],x["duration"],x["steps"],x["id"]))
    write(dest/"ranking.csv",board)
    best=board[0]
    selected=dict(pick=best["id"],viable=sum(not x["excluded"] for x in board),
                  inBand=sum(not x["excluded"] and not x["worst"] for x in board),
                  candidates=len(board),train=plan["train"],source=plan["source"])
    assert selected["viable"]
    (dest/"selected.json").write_text(json.dumps(selected,indent=2)+"\n")
    return selected

if __name__=="__main__":
    print(score(*map(Path,sys.argv[1:])))
