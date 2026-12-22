# 26~29R 선택형 배치 독립 검수

2026-12-22 KST · v0.12.25 P13 · REQ-164~170 · 기준 `0d27730fdb2bd6cf757191907967627927b29344`

**보통 다크엘프·사제 4·4 및 6·2 편성의 선택형 배치 안내는 정해진 검증 조건을 충족했다.** 독립 검수에서 보스·전투·보상·저장 변경을 발견하지 못했다. 사람의 난이도 체감과 전체 밸런스 해결은 판정 범위 밖이다.

| 모집단 | 30R 진입 | 40R 진입 | 60R 진입 | 60R 승리 |
|---|---:|---:|---:|---:|
| 탐색 84001~84100, 300쌍 | 4→8 | 3→7 | 1→1 | 0→0 |
| 별도 85001~85100, 300쌍 | 4→11 | 3→10 | 1→2 | 1→2 |
| 별도 86001~86100, 300쌍 | 9→17 | 8→16 | 2→4 | 2→4 |
| 혼합·유동 86001~86030, 120쌍 | 90→90 | 90→90 | 90→90 | 90→90 |

기존 개발판 안내를 따르는 숙련 봇과 추가 배치까지 따르는 봇을 같은 시드·영입 목표로 비교했다. 별도 원거리 600쌍 중 실제 배치가 달라진 것은 49쌍, 153전이다. 30R 진입을 15판 추가했고 기존 13판을 모두 유지했다. 완주도 기존 3판을 유지하고 3판이 추가됐다. 600쌍은 서로 다른 시드 200개를 각 3가지 목표에 사용한 결과다. 추가 완주 표본이 적고 별도 검증에서 2·6의 이득은 확인되지 않았다.

## 검사와 결과

- [기준 자료](baseline.json)와 [독립 실행](reference.json) · 별도 디렉터리에 기준 커밋을 풀어 문서 검사와 빌드, 직전 10개 표를 재확인했다. 기준의 미완료 28건으로 출시 검사는 차단됐다. 게임 소스 루트의 모듈, king, 기존 실험 및 숙련 봇에서 표시 후보 3개를 별도로 기록하고 나머지 213개 기존 파일을 바이트 단위로 대조했다. 표시 후보 중 실제 변경은 ranged-advice와 frontline-note 두 곳이다.
- [참조 실행기](reference.mjs) · 기준 숙련 봇에 기존 안내를 반영할 선택 지점만 연결해 300판을 1R부터 실행했다. 5,817전 중 보스 1,026전이었다. 직전 원본과 17R 이후 1,080전의 29개 필드, 종료 상태, 전직 이력, 추천 칸이 일치했다. 새 탐색 원본의 공통 24,840개 전투 값도 일치했다. 25R 진입 목숨 1·2·3개인 집단의 30R 진입은 각각 0/21, 2/14, 2/4였다. 30R 진입 4건 중 실제 다크엘프·사제만 출전한 경우는 1건이었다.
- [독립 집계](recount.py)와 [검산 결과](recount.json) · 개발용 선정·집계 코드를 가져오지 않고 본 실험 20개 원본에서 직접 재계산했다. 실제 실행 경로 3,143건, 동일 선택으로 재사용한 경로 2,328건을 구분했다. 기록한 25,411전 중 보스 4,066전의 동일 시드·라운드 적 정보 지문 632묶음에서 불일치가 없었다. 정산, 갈림길 회복, 배치 가능 칸, 권능 충전과 선택, 재사용 조건을 검사했다. 93후보 순위, 6개 표 1,374행 32,985개 셀, selection.json과 counts.json이 일치했다. 1차 선정은 wings/archer/bank였고 개발판 검증은 2·6을 제외하고 주사위 선택을 유지하는 played로 구분했다.
- [연속 진행](replay.mjs) · 기준 엔진으로 표본 27경로를 1R부터 진행하고 각 26R 재개 원본과 정산·배치·보스 정보를 비교했다. 1,298전 중 17R 이후 보스 173전이었다. 26~28R 76전에서 사망 이벤트 대신 프레임의 적 ID를 직접 확인해 첫 처치 73건의 시각 일치, 미처치 3건을 확인했다. 이 가운데 실제 새 안내 모듈을 연결한 7경로 387전도 모두 일치했다.
- [표시 범위](scope.json) · 합성 상태에서 26~29R 수동 이동 128회, 병사별 추천 1,152회, 기존과 같아야 할 안내 6,236회와 전직 판정 7,388회가 통과했다. 추천 조회로 상태가 바뀌지 않았고 이동 후에도 추천이 일관됐다. 화면·브라우저 조작은 별도 검증 기록을 따른다.
- [다른 우선순위](support.json) · 18~19R 비교 기준 전투 306건과 집계표 11행의 주요 결과를 대조했다. 별도 실제 2·6 전투 60건에서 조기 전사는 44→10건, 처치는 20→46명이지만 승리는 모두 0건이었다. 성장 연구 집계 29행의 라운드별 진입·승리·목숨과 완주를 다시 계산했다. 30R 진입 8건에서 집중 강화나 근접 유지로 완주가 증가하지 않았다.

## 재현

저장소 루트에서 Bash, Git, Node.js 24, Python 3.12, xz를 사용한다. 기준 커밋만 임시 폴더에 풀고, 검증 스크립트와 실험 자료는 현재 체크아웃에서 읽는다.

```bash
set -euo pipefail
q=docs/validation/v0.12.25/passage28/qa
here=$PWD
tmp=$(mktemp -d)
mkdir "$tmp/base"
git archive 0d27730fdb2bd6cf757191907967627927b29344 | tar -xf - -C "$tmp/base"
(
  cd "$tmp/base"
  node tools/check-handoff.mjs > "$tmp/handoff.log"
  if node tools/check-handoff.mjs --release > "$tmp/release.log" 2>&1
  then exit 1
  fi
  node build.mjs
  python3 -B tools/balance-search/streak19/verify.py > "$tmp/verify.log"
  node "$here/$q/reference.mjs" | cmp - "$here/$q/reference.json"
  for phase in train holdout confirm
  do
    node "$here/$q/replay.mjs" "$here" "$phase" | cmp - "$here/$q/$phase.json"
    for mode in extra place played
    do
      node "$here/$q/replay.mjs" "$here" "$phase" "$mode" | cmp - "$here/$q/$mode-$phase.json"
    done
  done
  node "$here/$q/replay.mjs" "$here" control played | cmp - "$here/$q/played-control.json"
)
python3 -B "$q/baseline.py" "$tmp" | cmp - "$q/baseline.json"
python3 -B "$q/recount.py" | cmp - "$q/recount.json"
python3 -B "$q/support.py" | cmp - "$q/support.json"
node "$q/scope.mjs" "$tmp/base" | cmp - "$q/scope.json"
```
