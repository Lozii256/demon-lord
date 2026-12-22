#!/usr/bin/env bash
# From the repository root. Temporary checkpoints are never read from a user's game.
set -euo pipefail
p=tools/balance-search/passage28
q=docs/validation/v0.12.25/passage28
w=$(mktemp -d)
echo "$w"
mkdir "$w/save"
n=${1:-5}
[[ $n =~ ^[1-9][0-9]*$ ]]
batch(){
 local script=$1 name=$2 mode=$3 i id
 local -a ids=()
 for ((i=0;i<n;i++));do
   node "$p/$script.mjs" "$phase" "$i" "$n" "$w/save" "$w" "$mode" > "$w/$name.$i.jsonl" &
   ids+=($!)
 done
 for id in "${ids[@]}";do wait "$id";done
 python3 -B "$p/../ranged18/merge.py" "$w/$name.jsonl.xz" "$w/$name."*.jsonl
 xz -dc "$w/$name.jsonl.xz" | cmp - <(xz -dc "$q/$name.jsonl.xz")
}
for phase in train holdout confirm control;do
 batch baseline "base-$phase" ''
 batch trials "$phase" ''
 if [[ $phase == train ]];then
   python3 -B "$p/analyze.py" "$w" "$w"
   cmp "$w/selection.json" "$q/selection.json"
 fi
 batch extra "extra-$phase" ''
 batch extra "place-$phase" place
 batch played "played-$phase" ''
done
python3 -B "$p/report.py" "$w" "$w"
for f in "$w"/*.csv "$w"/counts.json;do cmp "$f" "$q/${f##*/}";done
python3 -B "$p/verify.py"
