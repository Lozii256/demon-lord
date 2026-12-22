#!/usr/bin/env bash
# From the checkout root. Use an empty scratch folder, never overwrite evidence.
set -euo pipefail
p=tools/balance-search/growth40
q=docs/validation/v0.12.25/growth40
w=$(mktemp -d)
printf 'Scratch: %s\n' "$w"
mkdir "$w/raw" "$w/save"
n=${JOBS:-4}
batch() {
  local script="$1" phase i pid
  shift
  for phase in "$@";do
    ids=()
    for ((i=0;i<n;i++));do
      node "$p/$script.mjs" "$phase" "$i" "$n" "$w/save" "$w/raw" > "$w/$script-$phase-$i.jsonl" &
      ids+=($!)
    done
    for pid in "${ids[@]}";do wait "$pid";done
    python3 -B "$p/../ranged18/merge.py" "$w/raw/$script-$phase.jsonl.xz" "$w/$script-$phase"-*.jsonl
    cmp <(xz -dc "$q/$script-$phase.jsonl.xz") <(xz -dc "$w/raw/$script-$phase.jsonl.xz")
  done
}
batch base train
batch trial train
batch screen train
python3 -B "$p/choose.py" "$w/raw" "$w/raw"
cmp "$w/raw/selection.json" "$q/selection.json"
batch trial extend
batch base test confirm extraA extraB mixed replicaA replicaB
batch trial test confirm extraA extraB mixed replicaA replicaB replicaMixed
batch played replicaA replicaB replicaMixed
python3 -B "$p/report.py" "$w/raw" "$w/raw"
python3 -B "$p/decision.py" "$w/raw" "$w/raw"
cmp "$q/decision.json" "$w/raw/decision.json"
for f in "$w/raw"/*.csv;do cmp "$q/${f##*/}" "$f";done
