"""Validate a pristine base archive and compare gameplay files to the candidate."""
from hashlib import sha256
from pathlib import Path
import sys,json
if not __debug__:raise SystemExit('Run without -O')
base=Path(sys.argv[1])
check=(base.parent/'check.log').read_text().splitlines()
assert any('170 active task(s), 28 unfinished' in row for row in check)
assert '28' in check
assert '6 aggregate tables, selection and phase counts reproduced.' in check
assert 'Independent recount matched.' in check
def digest(f):return sha256(f.read_bytes()).hexdigest()
build=base/'dist/Demon-Lord-v0.12.25.html'
assert build.stat().st_size==7528944
assert digest(build)=='23f136eca5d5b86f3b2f6c2c92bb431b9a61e5ef8aa2654d65ca5f3614d84a57'
def files(root):
    targets=[*root.glob('*.mjs'),*(root/'king').rglob('*'),*(root/'tools/balance-search/passage28').rglob('*'),root/'tools/composition-audit.mjs']
    return {str(f.relative_to(root)):digest(f) for f in sorted(targets) if f.is_file() and '__pycache__' not in f.parts}
old=files(base)
new=files(Path('.'))
delta=[name for name in sorted(old.keys()|new.keys()) if old.get(name)!=new.get(name)]
critical=['king/raids.mjs','king/march.mjs','king/run.mjs','king/hand.mjs','battle.mjs','game.mjs','campaign.mjs','king/dice.mjs','king/skills.mjs','king/balance-v01224.mjs','king/mastery.mjs','tools/composition-audit.mjs']
assert all(old[k]==new[k] for k in critical)
assert delta==['king/frontline-note.mjs','king/ranged-advice.mjs','tools/balance-search/passage28/passage28.test.mjs']
def total(x):return sha256(json.dumps(x,sort_keys=True).encode()).hexdigest()
print(json.dumps(dict(base='332cf00fdfdba723437b70358eeb1e544b5ec0f4',build=digest(build),tasks=170,unfinished=28,
    previousTables=6,baseFiles=len(old),currentFiles=len(new),baseDigest=total(old),currentDigest=total(new),
    changed=delta,protected={name:old[name] for name in critical}),indent=2))
