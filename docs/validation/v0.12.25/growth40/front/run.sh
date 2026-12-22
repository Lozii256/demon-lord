#!/usr/bin/env bash
set -eu
p=docs/validation/v0.12.25/growth40/front
out=$1
source=$2
name=$3
node "$p/test.mjs" "$source" 0 2 > "$out/$name.0.jsonl" & id=$!
node "$p/test.mjs" "$source" 1 2 > "$out/$name.1.jsonl"
wait "$id"
cat "$out/$name".{0,1}.jsonl | xz -c -T1 > "$out/$name.jsonl.xz"
