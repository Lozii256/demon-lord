#!/usr/bin/env bash
# From repository root. Creates a private, new working directory. No development files replaced.
set -euo pipefail
export PYTHONDONTWRITEBYTECODE=1
p=tools/balance-search/ranged18
q=docs/validation/v0.12.25/ranged18
w=$(mktemp -d)
printf 'Output directory %s\n' "$w"
out=$w/results
mkdir "$out" "$w/shards"
n=${JOBS:-4}
[[ $n =~ ^[1-9][0-9]*$ ]]
shards() {
  local key=$1 split=$2
  shift 2
  local pids=() i pid
  for ((i=0;i<n;i++)); do
    node "$@" "$i" "$n" "$split" > "$w/shards/$key-$i.jsonl" &
    pids+=("$!")
  done
  for pid in "${pids[@]}"; do wait "$pid"; done
}
merge() { python3 "$p/merge.py" "$out/$1.jsonl.xz" "${@:2}"; }
for start in 1 71001 73001; do
  node docs/validation/v0.12.25/four12/baseline.mjs "$w/main" "$start" "$((start+99))" > "$w/base-$start.jsonl"
done
shards train training "$p/replay.mjs" "$w/main" 04400 grid
merge training "$w"/shards/train-*.jsonl
python3 "$p/score.py" "$out/training.jsonl.xz" "$out"
A=$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["selected"][0])' "$out/selected.json")
confirm=$(python3 -c 'import json,sys;print(",".join(json.load(open(sys.argv[1]))["confirm"]))' "$out/selected.json")
test "$A" = d30h2k15
shards target holdout "$p/replay.mjs" "$w/main" 04400 "$confirm"
shards drop holdout "$p/replay.mjs" "$w/main" 04400 d0h2k15,d30h0k15,d30h2k0
merge drop "$w"/shards/drop-*.jsonl
for g in 02600 06200 04220 04202 24200 flex; do
  node "$q/samples.mjs" "$w/prep" "$g" 73001 73100 >> "$w/samples.jsonl"
  node "$p/replay.mjs" "$w/prep/$g" "$g" "$A" 0 1 holdout > "$w/cross-$g.jsonl"
done
xz -dc "$q/samples.jsonl.xz" | cmp - "$w/samples.jsonl"
python3 "$q/samples.py" "$w/prep" < "$w/samples.jsonl" | cmp - "$q/samples.csv"
cp "$q"/{samples,timing,overlap,position}.{csv,jsonl.xz} "$out/"
merge holdout "$w"/shards/target-*.jsonl "$w"/cross-*.jsonl
shards campaign holdout "$p/campaign.mjs" "$A" 04400,02600,06200,04220,04202,24200,flex
merge campaign "$w"/shards/campaign-*.jsonl
python3 "$p/report.py" "$out" "$out" main
for g in 02600 06200; do
  shards "multi$g" holdout "$p/replay.mjs" "$w/prep/$g" "$g" grid
done
merge multi "$w"/shards/multi*.jsonl
B=$(python3 "$p/multi.py" "$out" "$out")
test "$B" = d40h2k0
for g in 02600 06200 04220 04202 24200 flex; do
  node "$p/replay.mjs" "$w/prep/$g" "$g" "$B" 0 1 holdout > "$w/second-$g.jsonl"
done
merge cross-b "$w"/second-*.jsonl
python3 "$p/cross.py" "$out" "$out"
for g in 04400 02600 06200; do
  node "$q/samples.mjs" "$w/fresh" "$g" 74001 74100 > "$w/new-$g.jsonl"
  node "$p/replay.mjs" "$w/fresh/$g" "$g" "$A,$B" 0 1 fresh > "$w/test-$g.jsonl"
done
merge fresh-base "$w"/new-*.jsonl
merge fresh "$w"/test-*.jsonl
shards runs fresh "$p/campaign.mjs" "$A,$B" 04400,02600,06200
merge fresh-campaign "$w"/shards/runs-*.jsonl
python3 "$p/report.py" "$out" "$out" confirm
PYTHONPATH="$p" python3 -c 'from verify import *;d=Path(sys.argv[1]);fresh_campaign(d,d)' "$out"
python3 "$p/verify.py" "$out"
for f in "$out"/*.csv "$out"/*.json; do cmp "$f" "$q/${f##*/}"; done
for f in "$out"/*.xz; do cmp <(xz -dc "$f") <(xz -dc "$q/${f##*/}"); done
