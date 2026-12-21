"""Generate jobs from the committed plan; patch only isolated pilot runner copies."""
import json,re,sys,pathlib
plan=json.loads(pathlib.Path('tools/balance-v01224-plan.json').read_text())
builds=['six'+str(a) for a in range(5)]+['four'+str(a)+str(b) for a in range(5) for b in range(a+1,5)]+['mix'+str(a) for a in range(5)]
jobs=[]
if plan['phase']=='pilot':
    for variant in plan['variants']:
        for b in builds:jobs.append(dict(variant=variant,kind='comp',group=b,mode='normal',first=1,last=plan['pilotSeeds']))
else:
    for b in builds:
        for first in (1,51):jobs.append(dict(variant='final',kind='comp',group=b,mode='normal',first=first,last=first+49))
    for group in ('simple','regular','expert'):
        for mode in ('easy','normal'):
            for first in (1,51):jobs.append(dict(variant='final',kind='bot',group=group,mode=mode,first=first,last=first+49))
if len(sys.argv)==1:
    print(json.dumps({'include':jobs},separators=(',',':')))
else:
    variant=sys.argv[1]
    if variant!='final':
        p=pathlib.Path('king/balance-v01224.mjs');s=p.read_text()
        for wave,values in plan['variants'][variant].items():
            s,n=re.subn(rf'{wave}: Object.freeze\(\{{hp:[\d.]+,atk:[\d.]+\}}\)',f"{wave}: Object.freeze({{hp:{values['hp']:.2f},atk:{values['atk']:.2f}}})",s)
            assert n==1,wave
        p.write_text(s)
