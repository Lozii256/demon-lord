"""Print a deterministic baseline summary after running the commands in README.md."""
from pathlib import Path
import hashlib,json,re,subprocess,sys
if not __debug__:raise SystemExit("Enable Python assertions")
logs=Path(sys.argv[1])
read=lambda name:(logs/(name+'.log')).read_text()
tests={}
for suite,n in (('npm',199),('extra',26),('search',23)):
    summary={key:int(re.search(r'(?m)^(?:#|ℹ) '+key+r' (\d+)',read(suite))[1]) for key in ('tests','pass','fail','cancelled','skipped','todo')}
    assert summary['tests']==summary['pass']==n and not sum(summary[k] for k in ('fail','skipped','cancelled','todo'))
    tests[suite]=summary
assert '156 active task(s), 28 unfinished' in read('handoff') and read('release').count('release blocked')==28
assert '16 tables matched' in read('g26') and '60R replay matched' in read('g26')
html=Path('dist/Demon-Lord-v0.12.25.html')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert html.stat().st_size==7525685 and sha(html)=='5287b6bfef9f2bd4516060664fa0ef17b2c6e31d43a66fd8a35f4a74dad5a7d4'
protected=['battle.mjs','campaign.mjs','game.mjs','king/run.mjs','king/hand.mjs','king/raids.mjs','king/march.mjs','king/skills.mjs','king/tactics.mjs','king/balance-v01224.mjs','tools/composition-audit.mjs']
print(json.dumps(dict(status='PASS',base='4bbe959e71a6d7e48f8acfbebc44ef89f0e6fd9e',
    tests=tests,total=sum(d['pass'] for d in tests.values()),tasks=156,blocked=28,previousTables=16,
    build=dict(bytes=html.stat().st_size,sha256=sha(html)),
    protected={name:sha(Path(name)) for name in protected}),indent=2))
