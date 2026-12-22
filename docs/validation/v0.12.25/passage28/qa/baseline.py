"""Inspect the baseline archive, verify protected files and recount the old guided set."""
from pathlib import Path
from hashlib import sha256
from collections import Counter
import lzma,json,sys
if not __debug__:raise SystemExit('Enable assertions')
tmp=Path(sys.argv[1])
base=tmp/'base'
evidence=Path('docs/validation/v0.12.25/streak19')
old=evidence/'applied.jsonl.xz'
digest=lambda p:sha256(p.read_bytes()).hexdigest()
assert digest(old)==digest(base/old)
assert (base/'king/index.html').read_text().find('Demon Lord · v0.12.25')>=0
assert '163 active task(s), 28 unfinished' in (tmp/'handoff.log').read_text()
assert (tmp/'release.log').read_text().count('release blocked')==28
assert 'Verified 11 protected files, 10 tables' in (tmp/'verify.log').read_text()
build=base/'dist/Demon-Lord-v0.12.25.html'
assert build.stat().st_size==7528448
assert digest(build)=='cf2b9b4a581cf29317a87ed056ccdc982ff880e6439c1307fdf7e3811aafa225'
files=sorted([p.relative_to(base) for p in [*base.glob('*.mjs'),*(base/'king').rglob('*'),*(base/'tools/balance-search/streak19').rglob('*'),base/'tools/composition-audit.mjs'] if p.is_file()])
advice={'king/ranged-advice.mjs','king/frontline-note.mjs','king/ui.mjs'}
other=[p for p in files if str(p) not in advice]
for p in other:assert digest(p)==digest(base/p),p
out={'base':'0d27730fdb2bd6cf757191907967627927b29344','tasks':163,'releaseBlocked':28,
     'build':{'bytes':build.stat().st_size,'sha256':digest(build)},
     'protected':len(other),'protectedSHA256':sha256(''.join(str(p)+' '+digest(p)+'\n' for p in other).encode()).hexdigest(),
     'adviceSHA256':{p:digest(Path(p)) for p in sorted(advice)},'referenceSHA256':digest(old)}
raw=[x for x in map(json.loads,lzma.open(old)) if x['id'] in ('04400.2','02600.3','06200.2')]
assert len(raw)==len(set((x['seed'],x['id']) for x in raw))==300
assert Counter(x['seed'] for x in raw)==Counter({k:3 for k in range(84001,84101)})
rows=[x['rows']['guided'] for x in raw]
out['rounds']={}
for r in range(25,31):
    waves=[v['w'][r-17] for v in rows if v['end']>=r]
    party=Counter(w[1] for w in waves)
    out['rounds'][r]=dict(n=len(waves),win=sum(w[2] for w in waves),party=dict(sorted(party.items())),
       hp=[sum(w[3]==life for w in waves) for life in (1,2,3)],
       charged=sum(w[5]==100 for w in waves),window=sum(bool(w[6]) for w in waves),
       early=sum(w[14] is not None and w[14]<=5 for w in waves),noKill=sum(not w[13] for w in waves))
out['reached30']=[dict(seed=x['seed'],goal=x['id'],end=v['end'],clear=v['clear'],
            composition26to30=[w[1] for w in v['w'][9:14]],final=v['w'][-1][1]) for x,v in zip(raw,rows) if v['end']>=30]
out['hp25']={}
for life in (1,2,3):
    scoped=[v for v in rows if v['end']>=25 and v['w'][8][3]==life]
    out['hp25'][life]={r:sum(v['end']>=r for v in scoped) for r in [25,26,27,28,29,30,40,60]}
print(json.dumps(out,indent=2))
