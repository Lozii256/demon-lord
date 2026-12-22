import json, pathlib
q=pathlib.Path('docs/validation/v0.12.25/pc-route')
for seed in (86016,86074,93002,11,75,110):
    x=json.loads((q/f'{seed}.json').read_text())
    end=x['final']
    assert x['start']==dict(seed=seed,mode='normal',nodes=[],pact=None)
    assert x['errors']==[] and x['seed']==seed
    assert [r['r'] for r in x['rounds']]==list(range(1,end['r']+1))
    assert end['history']==end['r'] and end['clear']==(end['r']==60 and x['rounds'][-1]['win'])
    assert all(c[2]=='restored' for c in x['checks'])
    assert x['checks'][-1][1]=='end'
    print(seed,end['r'],end['clear'],end['life'],end['stones'],len(x['actions']),len(x['checks']),[r['r'] for r in x['rounds'] if not r['win']])
for f in ('restart','final-restart','final-end'):
    x=json.loads((q/(f+'.json')).read_text())
    assert x['errors']==[]
    assert x['results'][-1]['stones']==29 and len(x['results'][-1]['nodes'])==8
    assert x['results'][-1]['history']==0
for f in ('layout-before','layout-first','fast-first','layout-after','fast-after','qa-fast'):
    a=list(map(json.loads,(q/(f+'.jsonl')).read_text().splitlines()))
    assert sorted(x['width'] for x in a)==[1280,1600]
    assert not any(x['err'] or x['count']['blocked'] or not x['count']['nums'] for x in a)
    print(f,*[sum(x['count'][k] for x in a) for k in ['frames','barOpposed','numNum','numBar','controls']])
