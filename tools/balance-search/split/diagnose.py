"""같은 시드의 30R 직전 상태가 동일한 전투만 진형·다른 손 비교에 사용한다."""
from collections import Counter
import json
import math
from pathlib import Path
from statistics import median
import sys
import batch2
from score import read_jsonl, require, campaigns

def med(xs):
    values=[x for x in xs if x is not None]
    return median(values) if values else None

def paired(original,alternative):
    vals=list(zip(original,alternative,strict=True))
    loss=[s for s,(a,b) in enumerate(vals) if a and not b]
    gain=[s for s,(a,b) in enumerate(vals) if not a and b]
    n=len(loss)+len(gain)
    # 동일 시드 중 승패가 갈린 쌍만 쓰는 양측 정확검정. 기술통계용, 다중검정 보정 없음.
    prob=min(1,2*sum(math.comb(n,i) for i in range(min(len(loss),len(gain))+1))/2**n)
    return dict(count=len(vals),lost=len(loss),gained=len(gain),p=prob)

def profile(rows):
    def population(k):
        group=[x[k] for x in rows if x[k]]
        cols=['hp','atk','stars3','abs','xp','priests','priest2','priest3','enemyHP','enemyAtk','life']
        return {'n':len(group),**{key:med(y[key] for y in group) for key in cols}}
    return {'n':len(rows),'wins':sum(x['win'] for x in rows),
            **{k:population(k) for k in ('at20','at21','at30')}}

def battle(rows,key):
    group=[r[key] for r in rows]
    return {'n':len(group),'wins':sum(t['win'] for t in group),
            'wipe':sum(not t['win'] and not t['left'] for t in group),
            'timeout':sum(t['timeout'] for t in group),
            'bossAlive':sum((t['bossHpLeft'] or 0)>0 for t in group),
            'frontWipe':sum(t['frontLeft']==0 for t in group),
            'hand':dict(Counter(t['hand'] or 'none' for t in group)),
            'firstCause':dict(Counter(t['firstCause'] or 'none' for t in group)),
            'median':{k:med(t[k] for t in group) for k in
                       ('front','firstDeath','time','damage','enemyDamage','heal','enemyHeal',
                        'enemyHpLeft','bossHpLeft','enemyLeft','handDamage')}}

def analyze(folder,name,base):
    rows=sorted(read_jsonl(folder/'trace.jsonl'),key=lambda x:x['seed'])
    require(len(rows)==len(base),'원정 수 오류')
    for r,ref in zip(rows,base):
        require(all(r[k]==ref[k] for k in ('name','seed','r','win','life','losses','heartLosses',
                'handActions','reversals','composition')),'일반 실행과 30R 관측 불일치')
        for t in [20,21,30]:
            require(bool(r['at'+str(t)])==(r['r']>=t),'진입 상태 오류')
        require(r['win20']==(20 not in r['losses'] if r['r']>=20 else None),'20R 오류')
        if r['r']==30:
            require(r['final']['win']==r['win'] and r['arranged'] is not None,'최종전 기록 누락')
            for k in ('final','arranged'):
                x=r[k]
                require(x['bossHpLeft'] is not None and (x['win'] or x['timeout'] or not x['left']),
                        '전투 종료 원인 확인 필요')
    reached=[r for r in rows if r['r']==30]
    win=[r for r in reached if r['win']]
    fail=[r for r in reached if not r['win']]
    saved=[r for r in fail if r['arranged']['win']]
    lost=[r for r in win if not r['arranged']['win']]
    alternate=[r for r in fail if any(r['alternatives'].values())]
    cohort=lambda pred:[r for r in reached if pred(r)]
    def split(fn):
        return {str(k):[sum(r['win'] for r in reached if fn(r)==k),sum(fn(r)==k for r in reached)]
                for k in sorted(set(map(fn,reached)))}
    out={'name':name,'all':profile(rows),'arrivals':profile(reached),
         'earlierDeaths':dict(Counter(str(r['r']) for r in rows if r['r']<30)),
         'per20':{str(k):profile([r for r in rows if r['win20']==k]) for k in [True,False]},
         'per20Reached':{str(k):profile(cohort(lambda r:r['win20']==k)) for k in [True,False]},
         'byStars3':split(lambda r:r['at30']['stars3']),'byPriests':split(lambda r:r['at30']['priests']),
         'beforeHand':sum(r['final']['beforeWin'] for r in reached),
         'beforeHandArranged':sum(r['arranged']['beforeWin'] for r in reached),
         'handSaved':sum(30 in r['reversals'] for r in reached),
         'alternativeWins':dict(Counter(k for r in fail for k,v in r['alternatives'].items() if v)),
         'alternativesAvailable':dict(Counter(k for r in fail for k in r['alternatives'])),
         'anyAlternative':[r['seed'] for r in alternate],
         'layoutSaved':[r['seed'] for r in saved], 'layoutLost':[r['seed'] for r in lost],
         'layoutChange':paired([r['win'] for r in reached],[r['arranged']['win'] for r in reached]),
         'arranged':battle(reached,'arranged'),
         'unresolved':[r['seed'] for r in fail if not r['arranged']['win'] and not any(r['alternatives'].values())]}
    # 첫 손 선택을 한 가지로 바꿨을 때 잃는 기존 승리까지 함께 센다.
    out['replaceHand']={}
    for key in ('guard','raise','rage','break'):
        rows_with_option=[r for r in reached if key in r['alternatives']]
        result=paired([r['win'] for r in rows_with_option],
                      [r['alternatives'][key] for r in rows_with_option])
        result['winsTotal']=len(win)+result['gained']-result['lost']
        out['replaceHand'][key]=result
    for label,group in [('win',win),('loss',fail),('layoutSavedDetail',saved),('layoutLostDetail',lost)]:
        out[label]={'profile':profile(group),'original':battle(group,'final'),'arranged':battle(group,'arranged')}
    return out

def main(root,dest):
    plan=json.loads((root/'plan.json').read_text())
    require(plan['stage']=='holdout','독립 검증 단계만 사용')
    names=['current','p13',plan['selected'],*plan.get('comparison',[])]
    data={n:campaigns(root,'holdout',n,plan['holdout'])['easy-simple'] for n in names}
    out={n:analyze(root/'holdout'/n,n,data[n]) for n in names}
    for n in names:
        out[n]['paired']={m:paired([r['win'] for r in data[m]],[r['win'] for r in data[n]]) for m in names}
        print(n,out[n]['all']['wins'],out[n]['arrivals']['n'],out[n]['layoutChange'],
              len(out[n]['anyAlternative']),len(out[n]['unresolved']))
    dest.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
    return out

if __name__=='__main__':
    main(Path(sys.argv[1]),Path(sys.argv[2]))
