# 3차 탐색 방법과 재현

버전 v0.12.25, 보통 숙련 봇, 0노드·무서약·주사위 모드. 기준은 [0dbf41e](https://github.com/Lozii256/demon-lord/commit/0dbf41e6fe4ffca0ca5b9744ba6b88c83eef280c)다. 이 실험을 포함한 개발 커밋에서 실행한다. 조회 명령은 `git log -1 --diff-filter=A --format=%H -- tools/balance-search/ranged3/engine.mjs`다.

## 비교 기준

- [탐색 설정](../../../../tools/balance-search/ranged3/plan.json)과 [순위 계산](../../../../tools/balance-search/ranged3/rank.py)을 원본과 함께 보관했다. 74001~74100은 직전 연구에서 이미 본 시드다. 이번에는 탐색에만 썼고 순위 확정 후 75001~75100을 새로 평가했다. 혼합 정책은 뒤 시드 중 앞 30개를 공유한다. 서로 다른 정책을 독립 시드로 더하지 않는다.
- `04400`은 다크엘프 4·사제 4, `02600`은 2·6, `06200`은 6·2를 목표로 한다. `04220`, `04202`, `24200`은 각각 다크엘프 4·사제 2에 뱀파이어·데몬·해골 2명을 더한다. `flex`는 현재 보유 병력과 유물을 보고 목표를 다시 정한다. 편성 코드 순서는 해골·다크엘프·사제·뱀파이어·데몬이다.
- 현행(live)은 1R부터 시작한다. 17R 준비 시작 시점의 상태를 그대로 복제하고 구매·영입·전직·배치·권능·정산·보상까지 다시 진행한다. 도달 전 탈락은 모든 후보에서 같으므로 1회만 계산하고 원정 통계에 포함한다. 탐색은 19R 정산과 다음 전환까지, 검증은 게임 종료까지 실행한다. 승패에 따라 달라진 성장과 권능은 다음 전투로 이어진다.
- 연구 조건은 **전투 직전 실제 원거리 8명**이다. 보통 17~19R 일반전에만 적용하고 10의 배수와 보스가 있는 전투를 제외한다. 보통 25R 같은 중간 보스전도 제외된다. `A18`은 18R에만 적용한다. `-late`는 같은 수치로 20R 이후 일반전까지 연장한 별도 진단이다. 보스전 자체에 대한 보정은 없지만 이전 성장·권능·잔여 목숨 차이로 결과가 달라질 수 있다.
- 후보 이름의 d는 받는 피해 감소율(20·30%), h는 사제의 4종 회복 기술이 재사용되기까지 필요한 공격 횟수 단축(1·2회, 최소 1회), k는 다크엘프 가하는 피해 증가율(15·30%), p는 비신화 공격 전직 사제(직업 1·3·4)의 피해 증가율(0·30·60%)이다. 외부 피해에는 배율을 적용하지 않는다. 기존 P13과 보스 수치는 바꾸지 않았다.
- A 연속은 `d30h2k15p0-keep`이다. keep은 원래 배치다. near는 성장 후 전투 직전에 13·33칸의 비신화 치유 전직 사제(직업 2·5·6)를 뒤로 보낸다. 대체자는 치유 기술이 없고 최대 체력 × (1 + 방어력 / 100)이 해당 사제의 90% 이상인 후방 병사 중 가장 튼튼한 병사다. 이 값은 배치 판단용 근사치다. `A-back`은 90% 제한을 없앤 대조군이다. 1성 응급 치유는 치유 전직자 수에서 제외하며 대체자로 쓰지 않는다.
- 48개 중 편성별 A 연속보다 20R 도달이 3판 이상 줄거나, 평균 전투 시간이 2초 넘게 늘거나, 5초 이내 첫 전사율이 5%p 넘게 늘어난 후보는 후순위로 밀었다. 나머지의 17~19R 실제 전원 원거리 합산 승률이 임시 비교 구간 45~55%에서 가장 멀리 벗어난 편성의 편차를 최소화한다. 동률은 편차 합계와 편성별 늘어난 초 합계의 두 배를 더한 값, 평균 시간 합계, A부터의 격자 거리, 후보명 순이다. 이 범위는 연구용 기준이다. 서로 다른 라운드의 난이도나 실제 채택 기준으로 확정하지 않았다.
- `campaign.csv`의 rN·wN은 목표별 전체 원정 중 N라운드 도달·승리다. sweep은 17~19R 전승이다. 뒤쪽 전투 지표는 세 라운드에 실제로 원거리 8명이었던 전투만 모았다. 후보에 따라 도달 집단이 바뀌므로 `pairs.csv`에 같은 시드의 신규 진입(gain)·상실(drop)과 공통 도달 양쪽의 패→승·승→패(flipWin·flipLoss)를 병기했다. changed는 발동·이동 표시를 제외한 기록 차이다.
- `waves.csv`의 r=0은 17~19R 합산, all은 전체, ranged는 실제 원거리 8명, exact는 목표 편성 일치, loss는 전체 중 패배다. 첫 전사·처치 시간은 해당 사건이 있는 전투의 평균이다. 5초 이내 전사는 early, 40초 이상은 long40이다. 공격 사제 피해 비중은 권능을 뺀 귀속 피해 합계끼리 나눈 값으로 유물 등의 피해도 포함될 수 있다. 이전 P13의 목표와 직접 비교하지 않는다. rank는 숙련 경로 수의 합이다.
- [사제 분석](priest.md)은 치유 전직 목표를 1R부터 바꾸므로 17R 도달과 편성 완성 자체가 달라진다. [4·4 패인 분석](path.md)은 같은 탐색 시드의 보조 관찰이다.

## 압축 원본

`train`, `holdout`, `mixed`의 JSONL은 한 줄당 한 목표·시드이며 rows에 후보별 최종 라운드 r, 잔여 목숨 life, 완주 clear와 17R부터의 전투 목록 w가 있다. 17R 미진입이면 live만 저장한다.

| w 인덱스 | 왼쪽부터 데이터 순서 |
|---|---|
| 0~5 | 라운드, 실제 편성, 최종 승리, 권능 전 승리, 시작 목숨, 권능 선택 |
| 6~11 | 초, 첫 전사 초, 첫 처치 초, 아군 생존, 처치 수, 적 수 |
| 12~17 | 권능 제외 피해, 받은 피해, 회복량, 흡수량, 권능 제외 공격 사제 피해, 아군 회복 기술 사용 합계 |
| 18~23 | 3성 수, 숙련 합계, 근접 수, 조건 발동, 교체 쌍 수, 전열 치유 전직자 수 |
| 24~29 | 치유 전직자 첫 전사 여부, 초기 적의 남은 체력 합, 초기 적 최대 체력 합, 보스 여부, 전투 직전 골드, 희귀 이상 수 |

## 재현 명령

저장소 루트에서 Node 24와 Python 3 표준 라이브러리를 사용한다. 앞부분은 이미 저장한 원본의 검산이다. 전투를 다시 돌리는 부분은 별도 임시 경로를 쓴다.

```bash
set -eu
p=tools/balance-search/ranged3
q=docs/validation/v0.12.25/ranged3
w=$(mktemp -d)
node --test "$p/ranged3.test.mjs"
python3 -B "$p/verify.py"
python3 -B "$q/qa/recount.py" "$q" all
node "$q/qa/controls.mjs" .
python3 -B "$q/qa/extract.py" . > "$w/archive.json"
node "$q/qa/audit.mjs" . "$w/archive.json" > "$w/audit-result.json"
cmp "$w/audit-result.json" "$q/qa/audit-result.json"
```

QA 결과 JSON에는 Node 버전이 기록된다. 실행 버전이 다르면 해당 항목도 확인한다. 훈련과 검증을 다시 실행할 때 다음 명령을 이어서 사용한다. 탐색군에서 먼저 수치와 배치를 확정한다.

```bash
for phase in train holdout mixed; do
  for slot in 0 1 2 3 4 5; do
    node "$p/run.mjs" "$phase" "$slot" 6 "$w/selected.json" > "$w/$phase-$slot.jsonl" &
  done
  wait
  python3 -B "$p/../ranged18/merge.py" "$w/$phase.jsonl.xz" "$w/$phase"-*.jsonl
  xz -dc "$q/$phase.jsonl.xz" > "$w/ref.jsonl"
  xz -dc "$w/$phase.jsonl.xz" | cmp - "$w/ref.jsonl"
  if [ "$phase" = train ]; then
    python3 -B "$p/rank.py" "$w" "$w"
    cmp "$w/selected.json" "$q/selected.json"
  fi
done
python3 -B "$p/summary.py" "$q" "$w"
for name in campaign.csv waves.csv pairs.csv counts.json ranking.csv; do
  cmp "$w/$name" "$q/$name"
done
```

원정 경로와 사제 목표 원본 재생은 [4·4 진단](path.md)과 [사제 전직 진단](priest.md)을 따른다. 훈련 원본은 이전 단계의 현행 및 A18 원정 600건과 17~19R 도달·승패·편성·주요 공통 열을 대조한다. 4·4 보조 원정 200건과 2·6 검증 원정 200건도 별도 실행기의 공통 열로 확인한다.

[치유 3명과 공격 강화의 사후 비교](p60-three.md)는 순위에 넣지 않았다. 그 결과를 본 뒤 새로운 76001~76100 시드에서 2·6 목표, 첫 전직부터 치유 3명 목표로 현행·A 연속·1위만 재검사했다. 17R 준비 이전의 탈락은 본 실험과 같이 공유한다. 아래 명령은 같은 셸에서 실행한다.

```bash
node "$p/confirm.mjs" > "$w/confirm.jsonl"
xz -dc "$q/confirm.jsonl.xz" | cmp - "$w/confirm.jsonl"
python3 -B "$p/confirm.py" "$q" "$w"
cmp "$w/confirm.csv" "$q/confirm.csv"
```
