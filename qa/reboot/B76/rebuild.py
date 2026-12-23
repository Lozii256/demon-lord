# Optional recovery from the B75 Sites checkout including history.
from pathlib import Path
import subprocess as sp,hashlib,json
def git(*args):return sp.check_output(['git',*args])
folder=Path('qa76/fixtures')
folder.mkdir(parents=True,exist_ok=True)
for name in '0885a50-app.js 0885a50-engine.js 0efba78.js 710ba23-engine.js 7cb7d15-engine.js ad3f65b-app.js ad3f65b-engine.js b9b2e8d-fx.js b9b2e8d-sprites.js b9b2e8d-stage-light.js b9b2e8d.js ba2e511.js c1bcfa2.js'.split():
 ref,sep,f=name.partition('-')
 data=git('show',ref[:7]+':dist/'+(f if sep else 'engine.js'))
 (folder/name).write_bytes(data)
art={f[5:]:hashlib.sha256(git('show','28ae15b:'+f)).hexdigest() for f in git('ls-tree','-r','--name-only','28ae15b','dist/art48','dist/units').decode().splitlines()}
(folder/'art.json').write_text(json.dumps(art))
Path('qa76/run.sh').write_text(r"""#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p qa76
printf '%s\n' app fx troops engine draft-parity compat17 compat20 gear20 live-hit wave-growth sprites20 effect-data sound combat20 opener forecast21 expectation | xargs -n1 -P4 bash -c '
t="$1";args=()
if [[ "$t" == combat20 ]];then args+=("--all-fights");fi
out=qa76/test-$t.log
node "test-$t.cjs" "${args[@]}" >"$out" 2>&1
code=$?
echo "exit $code" >>"$out"
echo "$t $code"
exit "$code"' check

node analysis021c/sync-check.cjs >qa76/sync.log && tail -1 qa76/sync.log
""")
