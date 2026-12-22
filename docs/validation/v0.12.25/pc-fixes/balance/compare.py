"""Node 24, Python 3.11+. Run at the root of each tested checkout.
python3 -B PATH/compare.py run OUTPUT
python3 -B PATH/compare.py report BEFORE_OUTPUT AFTER_OUTPUT > summary.json
"""
import collections, csv, itertools, json, os, statistics, subprocess, sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from zipfile import ZipFile

here=Path(__file__).resolve().parent
base=Path('tools/balance-search')
runner=base/'split/run.mjs'
policy=['easy-simple','normal-expert','normal-regular','easy-expert','normal-simple','easy-regular']
starts=(52001,61001)
targets=json.loads((base/'plan.json').read_text())['targets']

def count(task):
    return 100 if task=='easy-simple' else 20

def inputs():
    return itertools.product(policy,starts)

def run(root):
    root.mkdir(parents=True,exist_ok=False)
    def job(item):
        task,start=item
        if start:
            prefix=f'{task}-{start}'
            osenv=dict(os.environ,OBSERVATIONS=str(root/(prefix+'-boss.jsonl')))
            cmd=['node','--import',here/'observe.mjs',runner,'live',task,str(start),str(start+count(task)-1)]
            filename=prefix+'.jsonl'
        else:
            cmd=['node',runner,'live',task]
            osenv=None
            filename='replay.csv' if task=='replay' else 'new.jsonl'
        with (root/filename).open('xb') as out:
            subprocess.run(cmd,env=osenv,stdout=out,check=True)
        print('done',filename,flush=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(job,[*inputs(),('new',0),('replay',0)]))

def rows(path):
    return list(map(json.loads,path.read_text().splitlines()))

def reference(path,name,n):
    replay=name=='replay.csv'
    folder='train' if replay else 'holdout'
    data=Path('docs/validation/v0.12.25/split-search')
    with ZipFile(data/('training.zip' if replay else 'validation.zip')) as zipf:
        archive=zipf.read(f'{folder}/p13/{name}').replace(b'"name":"p13"',b'"name":"live"')
    expected=archive.splitlines()[:n]
    assert path.read_bytes().splitlines()==expected, path

def campaign(folder,task,start,old):
    prefix=f'{task}-{start}'
    path=folder/(prefix+'.jsonl')
    camp=rows(path)
    assert [r['seed'] for r in camp]==list(range(start,start+count(task)))
    if old and start==52001:
        reference(path,task+'.jsonl',count(task))
    for r in camp:
        assert (r['name'],r['task'],r['mode']+'-'+r['policy'])==('live',task,task)
        assert r['losses']==r['heartLosses'] and (r['win'] or r['r'] in r['losses'])
        assert r['win']==(r['r']==(30 if r['mode']=='easy' else 60) and r['r'] not in r['losses'])
    lookup={r['seed']:r for r in camp}
    boss=rows(folder/(prefix+'-boss.jsonl'))
    assert [(b['seed'],b['r']) for b in boss]==[(r['seed'],w) for r in camp for w in (20,30) if r['r']>=w]
    for b in boss:
        r=lookup[b['seed']]
        assert b['win']==(b['r'] not in r['losses'])
        assert b['hand']==dict(r['handActions']).get(b['r'])
        assert all(len(u)==17 and u[11]>=0 for u in b['roster'])
    return camp,boss

def group(battles):
    units=[u for b in battles for u in b['roster']]
    front=[u for u in units if u[7] and u[8]<2]
    priest=[u for u in units if u[1]==2 and u[2] in (1,3,4) and u[4]!=4]
    total=lambda seq,col:sum(x[col] for x in seq)
    dmg=total(units,11)
    return dict(n=len(battles),wins=sum(x['win'] for x in battles),alive=total(units,10),deployed=len(units),
                frontMelee=len(front),frontNoAttack=sum(x[9]==0 for x in front),
                someFrontIdle=sum(any(u[7] and u[8]<2 and not u[9] for u in b['roster']) for b in battles),
                preBattleLife=sum(b['life'] for b in battles),handUsed=sum(b['hand'] not in (None,'hold') for b in battles),
                timeout=sum(not b['win'] and b['time']==60 and any(x[10] for x in b['roster']) for b in battles),
                firstDeathBy=dict(sorted(collections.Counter(x['first']['cause'] for x in battles if x.get('first')).items())),
                survivedNoAttack=sum(x[9]==0 and x[10] for x in front),frontAlive=total(front,10),
                damage=dmg,hand=total(units,12),frontDamage=total(front,11),heal=total(units,13),
                attackPriestDamage=total(priest,11),attackPriestAlive=total(priest,10),attackPriests=len(priest),
                attackPriestShare=round(100*total(priest,11)/dmg,3) if dmg else None)

def summary(c,b):
    return dict(n=len(c),win=sum(x['win'] for x in c),medianR=statistics.median(x['r'] for x in c),
                rounds=sum(x['r'] for x in c),losses=dict(sorted(collections.Counter(w for x in c for w in x['losses']).items())),
                endLoss=dict(sorted(collections.Counter(x['r'] for x in c if not x['win']).items())),
                boss={str(w):group([x for x in b if x['r']==w]) for w in (20,30)})

def replays(before,after):
    reference(before/'replay.csv','replay.csv',95)
    def get(folder):
        with (folder/'replay.csv').open() as f:
            data=list(csv.DictReader(f))
        assert len(data)==94
        sums={k:sum(int(x[k]) for x in data) for k in ['priest','team','team_hand_damage','priest_hand_credit','win']}
        sums['share']=round(100*sums['priest']/sums['team'],4)
        sums['noHandShare']=round(100*(sums['priest']-sums['priest_hand_credit'])/(sums['team']-sums['team_hand_damage']),4)
        return [int(x['seed']) for x in data],sums
    a,x=get(before)
    b,y=get(after)
    assert a==b and len(set(a))==94
    return dict(before=x,after=y,target=targets['share'])

def guard(before,after):
    reference(before/'new.jsonl','new.jsonl',1280)
    def get(root):
        records=rows(root/'new.jsonl')
        result={(r['field'],r['seed'],r['g'],r['phase']):r for r in records}
        assert len(result)==len(records)==1280
        assert set(result)==set(itertools.product(['solo','packed','squad17','squad19'],range(53001,53017),range(4),['pre1','post2','pre2','judge','plague']))
        return result
    a,b=get(before),get(after)
    assert all(all(a[k][col]==b[k][col] for col in ('abs','job','el','mark','rune')) for k in a)
    trials=[k for k in b if k[0].startswith('squad') and k[-1] in ('post2','judge','plague')]
    pairs=[(k,(*k[:-1],'pre1' if k[-1]=='post2' else 'pre2')) for k in b if k[0] in ('solo','packed') and k[-1] in ('post2','judge','plague')]
    drops=lambda src:[k for k,j in pairs if src[k]['first']<src[j]['first'] or src[k]['total']<src[j]['total']]
    return dict(rowsPerVersion=len(a),identical=sum(a[k]==b[k] for k in a),singleOrPacked=len(pairs),
                beforeDrops=drops(a),afterDrops=drops(b),squadPairs=len(trials),
                squadWonThenLost=[k for k in trials if a[k]['win']>b[k]['win']],
                squadLostThenWon=[k for k in trials if a[k]['win']<b[k]['win']],
                plagueReduced=sum(b[k]['total']<a[k]['total'] for k in b if k[0]=='packed' and k[-1]=='plague'))

def compare(before,after):
    result={'target':{t:targets[t] for t in policy},'guards':guard(before,after),'fixed60':replays(before,after),'campaigns':{}}
    both={t:([],[],[],[]) for t in policy}
    for task,start in inputs():
        a,x=campaign(before,task,start,True)
        b,y=campaign(after,task,start,False)
        for group,rows_ in zip(both[task],(a,x,b,y)):
            group.extend(rows_)
        result['campaigns'][f'{task}-{start}']=dict(before=summary(a,x),after=summary(b,y),
            wonThenLost=[u['seed'] for u,v in zip(a,b) if u['win'] and not v['win']],
            lostThenWon=[u['seed'] for u,v in zip(a,b) if v['win'] and not u['win']])
    result['combined']={}
    for task,(a,x,b,y) in both.items():
        result['combined'][task]=dict(before=summary(a,x),after=summary(b,y),
            wonThenLost=sum(u['win'] and not v['win'] for u,v in zip(a,b)),
            lostThenWon=sum(v['win'] and not u['win'] for u,v in zip(a,b)))
    print(json.dumps(result,ensure_ascii=False,indent=2))

def classes(before,after):
    # All origin/job/star metrics exclude damage credited by the hand.
    out=csv.writer(sys.stdout,lineterminator='\n')
    out.writerow(('version','policy','round','origin','job','stars','mythic','units','alive','attacks','damage','hand','heal','taken','shield','front','idleFront','sumLevels'))
    for name,root in [('before',before),('after',after)]:
        totals=collections.defaultdict(lambda:[0]*11)
        for task,start in inputs():
            _,boss=campaign(root,task,start,name=='before')
            for b in boss:
                for u in b['roster']:
                    key=(task,b['r'],u[1],u[2],u[3],int(u[4]==4))
                    front=int(u[7] and u[8]<2)
                    inc=(1,u[10],u[9],*u[11:16],front,int(front and not u[9]),u[5])
                    totals[key]=[a+c for a,c in zip(totals[key],inc,strict=True)]
        for key,v in sorted(totals.items()):out.writerow((name,*key,*v))

if __name__=='__main__':
    if sys.argv[1]=='run':run(Path(sys.argv[2]).resolve())
    elif sys.argv[1]=='report':compare(Path(sys.argv[2]),Path(sys.argv[3]))
    elif sys.argv[1]=='classes':classes(Path(sys.argv[2]),Path(sys.argv[3]))
    else:raise ValueError('run, report or classes required')
