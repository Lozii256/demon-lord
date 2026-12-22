"""Paired seed outcomes and per-battle follow-up. All counts include no-shows in n."""
from math import ceil
from pathlib import Path
from statistics import mean, median
import json
import sys
from rank import A, arms, early, groups, load, ranged, read, row, write

def avg(seq):
    return mean(seq) if seq else None

def stat(ws):
    n=len(ws)
    out=dict(battles=n,wins=sum(w[2] for w in ws),active=sum(w[21] for w in ws),
             movedBattles=sum(w[22]>0 for w in ws),swaps=sum(w[22] for w in ws),
             frontHealers=sum(w[23] for w in ws),healerFirst=sum(w[24] for w in ws),
             early=sum(map(early,ws)),noKill=sum(w[8] is None for w in ws),
             downFirst=sum(w[7] is not None and (w[8] is None or w[7]<w[8]) for w in ws),
             long40=sum(w[6]>=40 for w in ws),timeout=sum(w[6]>=60 and not w[2] for w in ws),
             lastLife=sum(w[4]==1 for w in ws),reversal=sum(w[2] and not w[3] for w in ws))
    dur=sorted(w[6] for w in ws)
    out.update(pct=100*out["wins"]/n if n else None,seconds=avg(dur),
               median=median(dur) if n else None,p90=dur[ceil(.9*n)-1] if n else None)
    for name,i in dict(firstDown=7,firstKill=8,alive=9,kills=10,damage=12,taken=13,heal=14,
                       shield=15,offensivePriest=16,casts=17,stars3=18,rank=19,enemyLeft=25,
                       enemyHP=26,gold=28,rare=29).items():
        out[name]=avg([w[i] for w in ws if w[i] is not None])
    total=sum(w[12] for w in ws)
    out["priestPct"]=100*sum(w[16] for w in ws)/total if total else None
    return out

def overview(rs,g,k):
    window=[w for r in rs for w in r["w"] if w[0]<20]
    out=dict(goal=g,id=k,n=len(rs),activeRuns=sum(any(w[21] for w in r["w"]) for r in rs),
             activeBoss=sum(w[21] and (w[0]%10==0 or w[27]) for r in rs for w in r["w"]),
             sweep=sum(sum(w[2] for w in r["w"][:3])==3 for r in rs),
             peak=max(r["r"] for r in rs),clear=sum(r["clear"] for r in rs))
    for j in (17,18,19,20,21,23,25,26,30,40,50,60):
        arr=[r for r in rs if r["r"]>=j]
        out[f"r{j}"]=len(arr)
        out[f"w{j}"]=sum(r["w"][j-17][2] for r in arr)
    return dict(**out,**stat([w for w in window if ranged(w)]))

def pairs(data,g,a,b):
    both=[(row(v,a),row(v,b)) for v in data.values()]
    d=dict(goal=g,base=a,test=b,n=len(both),later=sum(x["r"]<y["r"] for x,y in both),
           earlier=sum(x["r"]>y["r"] for x,y in both),changed=sum(
               (x["r"],x["life"],x["clear"],[w[:21]+w[23:] for w in x["w"]]) !=
               (y["r"],y["life"],y["clear"],[w[:21]+w[23:] for w in y["w"]]) for x,y in both))
    for j in (17,18,19,20,21,23,25,26,30,40,50,60):
        common=[(x["w"][j-17][2],y["w"][j-17][2]) for x,y in both if min(x["r"],y["r"])>=j]
        d.update({f"gain{j}":sum(x["r"]<j<=y["r"] for x,y in both),
                  f"drop{j}":sum(y["r"]<j<=x["r"] for x,y in both),
                  f"both{j}":len(common),f"flipWin{j}":sum(y>x for x,y in common),
                  f"flipLoss{j}":sum(y<x for x,y in common)})
    return d

def previous(src):
    train=load(src,"train")
    old=read(src.parent/"ranged18"/"fresh-campaign.jsonl.xz")
    n=0
    for x in old:
        if x["goal"] not in groups:
            continue
        for key,arm in [("d0h0k0","live"),("d30h2k15","A18")]:
            before=x["rows"][key]
            cur=row(train[x["goal"]][x["seed"]],arm)
            assert cur["r"]==min(before["r"],19)
            assert (cur["r"]==19 and cur["life"]>0)==(before["r"]>=20)
            for w,b in zip(cur["w"],before["rounds"]):
                assert [w[i] for i in (1,20,2,4,5,18,19,13,14,6)]==b[:7]+b[8:]
            n+=1
    assert n==600
    path=read(src/"path.jsonl.xz")
    assert {x["seed"] for x in path}==set(train["04400"])
    for x in path:
        for arm,key in [("A18","single"),(A,"chain")]:
            cur=row(train["04400"][x["seed"]],arm)
            original=x[key]
            assert cur["r"]==min(original["r"],19)
            assert (cur["r"]==19 and cur["life"]>0)==(original["r"]>=20)
            for w,b in zip(cur["w"],original["waves"]):
                assert [w[i] for i in (0,1,2,4,5,6,7,8,9,13,14,18,19)]==[
                    b[k] for k in ("r","actual","win","life","handAction","t","firstDown","kill","alive","taken","heal","stars3","rank")]
    return train

def make(src,dest):
    pick=json.loads((src/"selected.json").read_text())["pick"]
    counts={}
    campaign,waves,paired=[],[],[]
    for phase in ("train","holdout","mixed"):
        table=previous(src) if phase=="train" else load(src,phase,pick)
        ids=sorted(arms(phase,pick))
        rows=[rec for seedmap in table.values() for rec in seedmap.values()]
        counts[phase]=dict(starts=len(rows),options=len(ids),evaluated=sum(len(x) for x in rows),
                          reusedEarlyExits=sum(len(x)==1 for x in rows),
                          loggedBattles=sum(len(y["w"]) for x in rows for y in x.values()),
                          active=sum(w[21] for x in rows for y in x.values() for w in y["w"]))
        if phase=="train":
            continue
        for g,seedmap in table.items():
            for k in ids:
                rs=[row(v,k) for v in seedmap.values()]
                campaign.append(overview(rs,g,k))
                ws=[w for r in rs for w in r["w"]]
                for j in [0]+sorted(set(w[0] for w in ws)):
                    seq=[w for w in ws if (w[0]==j if j else w[0]<=19)]
                    for scope,values in [("all",seq),("ranged",[w for w in seq if ranged(w)]),
                                         ("exact",[w for w in seq if w[1]==g]),("loss",[w for w in seq if not w[2]])]:
                        if values:
                            waves.append(dict(goal=g,id=k,r=j,scope=scope,**stat(values)))
                for other in ids:
                    if k!=other:
                        paired.append(pairs(seedmap,g,k,other))
    for name,lines in [("campaign",campaign),("waves",waves),("pairs",paired)]:
        write(dest/(name+".csv"),lines)
    (dest/"counts.json").write_text(json.dumps(counts,indent=2)+"\n")
    print(counts)

if __name__=="__main__":
    make(*map(Path,sys.argv[1:]))
