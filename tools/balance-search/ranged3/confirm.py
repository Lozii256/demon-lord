"""Fresh target-3 confirmation, after the exploratory 75001-series interaction."""
from pathlib import Path
import json
import sys
from rank import A, read, row, ranged, write
from summary import pairs, stat, overview

def confirm(src,dest):
    p=json.loads((src/'selected.json').read_text())['pick']
    assert p=='d30h2k15p60-keep'
    ids=['live',A,p]
    data={}
    for x in read(src/'confirm.jsonl.xz'):
        seed=x['seed']
        assert seed not in data and x['goal']=='02600' and x['target']==3
        rows=data[seed]=x['rows']
        assert set(rows)==(set(ids) if rows['live']['r']>=17 else {'live'})
        for k,v in rows.items():
            assert [w[0] for w in v["w"]]==list(range(17,v["r"]+1))
            for w in v["w"]:
                assert not w[22] and w[21]==int(k!='live' and w[0]<20 and ranged(w))
                assert not (w[27] and w[21])
            if not any(w[21] for w in v["w"]):
                assert v==rows["live"]
    assert sorted(data)==list(range(76001,76101))
    results=[]
    for k in ids:
        rs=[row(x,k) for x in data.values()]
        u=overview(rs,'02600',k)
        out=dict(id=k,n=u["n"],sweep=u["sweep"],**{f"r{j}":u[f"r{j}"] for j in (17,18,19,20,21,23,25,30,40,50,60)},clear=u['clear'])
        compare=pairs(data,'02600',A,k)
        for name in ['gain20','drop20','flipWin18','flipLoss18']:
            out[name]=compare[name]
        for j in [17,18,19,20]:
            ws=[w for v in rs for w in v['w'] if w[0]==j and w[1]=='02600']
            s=stat(ws)
            for name in ['wins','battles','early','median','priestPct','heal']:
                out[f'exact{j}_{name}']=s[name]
        common=[(a,b) for v in data.values() for a,b in zip(row(v,A)['w'],row(v,k)['w'])
                if a[0]==b[0]==18 and a[1]==b[1]=='02600']
        out.update(commonExact18=len(common),newWins=sum(a[2]<b[2] for a,b in common),
                   newLosses=sum(a[2]>b[2] for a,b in common))
        results.append(out)
    write(dest/'confirm.csv',results)
    print('Target 3',sum(map(len,data.values())),'paths,',
          sum(len(x['w']) for v in data.values() for x in v.values()),'recorded battles')

if __name__=='__main__':
    confirm(*map(Path,sys.argv[1:]))
