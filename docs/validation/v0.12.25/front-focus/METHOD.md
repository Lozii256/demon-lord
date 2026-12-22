# 전열과 표적 선택 실험 재현

2026-12-22 KST · v0.12.25 · 보통 주사위 원정 · 숙련 봇 · 0노드·무서약 · [기준 dec79e9](https://github.com/Lozii256/demon-lord/commit/dec79e9b35f1ec37c58c2991d787b149e6cc818b)

[실험 설정](../../../../tools/balance-search/front-focus/plan.json) · [실행기](../../../../tools/balance-search/front-focus/engine.mjs) · [실행 순서](../../../../tools/balance-search/front-focus/run.mjs) · [3차 원정 규격](../ranged3/METHOD.md)

## 무엇을 비교했나

기본 전투의 1초는 20틱이다. [전투 코드](../../../../battle.mjs)는 양쪽의 공격을 처리한 후 사망을 확정한다. [전술](../../../../king/tactics.mjs)의 orders가 사거리 안에서 저격 계열은 적 공격력·사거리·체력 비율, 나머지 원거리는 밀집도와 거리를 고려해 표적을 정한다. 일부 기술은 [aim](../../../../king/aim.mjs)에서 다시 조준한다. 전열 전투에서 원거리 병사는 뒤로 물러나지 않는다. 상대 근접이 없으면 적 근접병은 앞에 가장 가까운 생존자를 추격한다.

아래 정책은 **보통 17R 이후 일반전, 전투 시작 시 실제 원거리 8명**인 경우에만 사용했다. 보스가 있거나 5의 배수인 전투, 혼합 전투, 다른 난이도 등은 제외한다. 매 전투 새로 판정한다. 인메모리 실험으로 게임 소스·저장·빌드에는 효과가 들어가지 않는다.

| 코드 | 규칙 |
|---|---|
| L | 주어진 준비 상태에서 현행 전투 규칙 |
| P | 전투 개시 8초 이내이면서 첫 적 처치가 확정되기 전까지 13·33칸 아군이 받는 적의 직접 피해 30% 감소. 반사·전가 등 외부 피해 제외 |
| F | 같은 시간에 아군 원거리 기본 표적을 각자의 사거리 안에서 현재 체력이 가장 낮은 적으로 변경. 동률은 ID가 작은 쪽. 원래 표적이 사거리 밖인 경우와 도발 강제 대상은 유지. 기술 고유의 재조준과 범위 판정 유지 |
| PF | P와 F 동시 적용 |
| A | 이전 실험안. 받는 피해 30% 감소, 사제 회복 재사용까지 공격 2회 단축, 다크엘프 피해 15% 증가. 원정에서는 17~19R에만 적용 |
| AF | A에 F를 추가. 원정에서는 17R 이후 일반전에 F를 유지하고 19R을 지나면 A는 종료 |
| A+P, A+F, A+PF | 17~19R에는 A만 적용하고 21R 이후 일반전에서 각각 P, F, PF만 적용 |
| AF2 | 사후 18R 재검사에만 사용. AF의 8초 한도를 고정하고 F 종료 시점을 두 번째 적 처치로 연장 |

P·F 시간은 첫 적의 사망 틱을 포함하고 소환수 처치는 제외한다. P는 각 피해에, F는 매 틱 표적 결정에 적용된다. F가 표적을 바꾼 횟수는 발사 횟수와 다르다. 모든 사수가 같은 적을 공격하도록 강제하지 않는다. A와 P의 피해 감소를 중첩한 실험은 없다. 18R 단독 조건과 원정의 적용 구간은 구분한다.

## 표본과 해석

편성 코드는 해골·다크엘프·사제·뱀파이어·데몬 순서다. `.2`와 `.3`은 첫 전직부터 목표로 한 치유 사제 수다. 실제 달성 인원은 영입에 따라 달라진다. 04400.2, 02600.2, 02600.3, 06200.2는 각각 4·4, 2·6, 치유 전직 3명 목표의 2·6, 6·2다. 혼합 비교는 다크엘프 4·사제 2에 뱀파이어(04220), 데몬(04202), 해골(24200) 2명을 추가한 목표 및 유동 선택(flex)이다. 02600.3의 L은 치유 인원 목표를 바꾼 상태에서 전투 규칙만 현행이다.

- **현행 원인** [contact.md](contact.md)는 75001~75100의 현행 원정 300판이다. 초반 피격 집중은 첫 아군 전사 또는 첫 적 처치 중 빠른 사건까지 측정했다. 해당 문서의 첫 처치 직전과 5초 고정 구간도 별도로 구분한다.
- **전투 단독 비교** [paired.jsonl.xz](paired.jsonl.xz)는 75001~75100 시드의 네 정책을 A로 진행하면서 18·21·23·26R에 실제 조건을 충족하면 배치 직후의 준비 상태를 복사한다. [fixed.csv](fixed.csv)는 복사한 한 상태에 L·P·F·PF·A·AF를 각각 적용한다. 21R 이후의 단독 A·AF도 그 전투에서만 A를 켠다. 해당 라운드를 생략하거나 재전투 결과를 원정에 정산하지 않는다. 18R의 L은 17R에 A를 쓴 집단이므로 현행 1R 출발 통계와 다르다.
- **집중도** [window.jsonl.xz](window.jsonl.xz)는 같은 상태의 L과 F, A와 AF 각각의 첫 5초 피해를 다시 기록했다. 먼저 처치할수록 다음 적에 피해가 분산되어 보일 수 있다. [window.csv](window.csv)는 매 쌍에서 양쪽 모두 적을 처치하기 전까지만 같은 시간으로 비교한다. 100틱과 양쪽의 첫 처치 직전 틱 중 가장 이른 시점이다. 양쪽 모두 피해를 준 전투만 사용한다. basic=1은 평타·저격, 0은 권능을 뺀 모든 아군 피해다. 각 전투에서 피해를 가장 많이 받은 적 한 명의 피해를 더해 해당 집단의 피해 총합으로 나눈다. more와 less는 전투별 비중이 늘거나 줄어든 사례다.
- **성장 경로** [new.jsonl.xz](new.jsonl.xz)는 77001~77100의 목표별 100판이다. [mixed.jsonl.xz](mixed.jsonl.xz)는 이 중 앞 30개 시드를 혼합 목표별로 썼다. 17R 첫 영입 전의 상태부터 복제해 각 정책을 게임 종료까지 독립 실행했다. 17R 전 탈락은 L만 실행하고 각 정책의 분모에 포함한다. 전투 결과와 실제 성장, 영입, 보상, 권능, 사건 회복, 전직이 다음 라운드로 이어진다. 도달은 패배 후 목숨으로 넘어간 경우도 포함한다. 권능 재실행이 있으면 최종 전투만 집계한다. 승패가 바뀌면 이후 보스전 시작 상태도 달라질 수 있다.
- **보조 및 추가 확인** [강도 분리](minimum.md)와 [첫 처치 이후](follow.md)는 76001~76100의 2·6 치유 3명 목표다. [second.jsonl.xz](second.jsonl.xz)는 추가 시드 78001~78100에서 4·4, 2·6 치유 3명 목표, 6·2를 A로 진행한다. 18R 준비 상태를 공유하고 A·AF·AF2만 재전투한다. 이 후속 실험은 두 번째 적까지 조준하는 효과를 분리하며 전체 원정 성과는 측정하지 않는다.
- 여러 편성, 같은 시드의 전투, 파생 가설 실험과 QA의 반복 실행은 독립 표본으로 합산하지 않는다. 같은 시드에서도 표적이 달라지면 난수 사용 순서나 권능 위기 시점이 달라질 수 있다. 사람의 선택·체감은 별도 검증이 필요하다.

## 원본 형식

`paired`의 row는 A의 원정, tests는 동일 상태에서 다시 싸운 결과다. `new`와 `mixed`의 rows는 정책별 원정이다. 원정의 r은 마지막 도달, clear는 완주, life는 종료 시 목숨, w는 17R 이후 전투 목록이다. w의 0~29는 [3차 규격](../ranged3/METHOD.md)을 재사용한다. 21번은 **A 발동만** 나타낸다. P와 F의 개입은 40~41번에 기록했다.

| w 위치 | 기록 |
|---|---|
| 30~33 | 첫 처치 틱까지의 피격 합계, 그중 13·33칸 피격, 첫 전사 틱까지의 피격, 첫 5초 앞 두 칸 피격 |
| 34~36 | 첫 5초 권능 제외 피해의 피격 대상 수, 합계, 대상 한 명이 받은 최대 누적 피해 |
| 37~39 | 같은 세 항목을 아군 평타·저격에만 한정 |
| 40~44 | 표적 선택 변경 건수, P가 적용된 피해 건수, 첫 전사 위치·원인, 일반전 원거리 8명 조건 충족 여부 |

첫 처치나 전사가 없으면 해당 누적값은 전투 종료까지다. tests는 승리, 권능 전 승리, 권능 선택, 시간, 첫 전사, 첫 처치, 아군 생존, 적 처치, 권능 제외 피해, 받은 피해, 회복, 흡수를 담고 위 15개 항목을 덧붙인다. window의 각 타격은 틱·대상 ID·실제 피해·평타/저격 여부 순이다. 실제 체력 피해는 보호막과 초과 피해를 제외한다.

[원정 표](campaign.csv)의 rN은 N라운드 진입, winN은 승리, gain·drop은 ref 대비 진입 획득과 상실, flipWin·flipLoss는 양쪽 도달 전투에서 승패가 바뀐 수다. [라운드 표](waves.csv)의 all은 전체 도달, exact는 목표 종족 수 일치, ranged는 보스를 제외한 실제 전원 원거리다. fixed 표에서 group=all은 네 목표의 전투 합계다. 첫 전사 및 처치 시간은 그 사건이 발생한 전투만의 중앙값이다. noKill은 처치가 전혀 없는 전투, downBeforeKill은 첫 전사가 처치보다 빠르거나 전사 후 처치하지 못한 전투, ties는 같은 틱에 발생한 경우다. killDeltaVs는 두 경우 모두 처치가 있는 쌍의 평균 시간차다.

## 재현 명령

기록 커밋은 `git log -1 --diff-filter=A --format=%H -- tools/balance-search/front-focus/engine.mjs`로 조회한다. 해당 커밋을 체크아웃하고 저장소 루트에서 Node 24, Python 3.11 이상, xz를 사용한다.

```bash
set -eo pipefail
p=tools/balance-search/front-focus
q=docs/validation/v0.12.25/front-focus
w=$(mktemp -d)
node --test "$p/front-focus.test.mjs"
python3 -B "$p/verify.py"
python3 -B "$q/qa/recount.py" "$q" all
node "$q/qa/pristine.mjs" . > "$w/pristine.json"
node "$q/qa/audit.mjs" . "$w/pristine.json" > "$w/audit-result.json"
cmp "$w/audit-result.json" "$q/qa/audit-result.json"
```

QA 출력은 Node 버전도 기록한다. 실제 재실행은 다음과 같다. 한 프로세스씩 실행해도 병렬 실행과 동일하게 시드와 목표를 정렬하며 압축을 푼 원본을 대조한다. 기존 결과는 덮어쓰지 않는다.

```bash
for phase in paired new mixed window second; do
  case "$phase" in
    window) node "$p/window.mjs" "$w/paired.jsonl.xz" > "$w/$phase.jsonl" ;;
    second) node "$p/second.mjs" > "$w/$phase.jsonl" ;;
    *) node "$p/run.mjs" "$phase" > "$w/$phase.jsonl" ;;
  esac
  python3 -B "$p/../ranged18/merge.py" "$w/$phase.jsonl.xz" "$w/$phase.jsonl"
  xz -dc "$w/$phase.jsonl.xz" > "$w/actual.jsonl"
  xz -dc "$q/$phase.jsonl.xz" | cmp - "$w/actual.jsonl"
done
python3 -B "$p/analyze.py" "$w" "$w"
python3 -B "$p/detail.py" "$w" "$w"
for name in fixed.csv campaign.csv waves.csv counts.json window.csv second.csv; do
  cmp "$q/$name" "$w/$name"
done
```

원인 계측, 강도 실험, 첫 처치 이후 비교는 각각 [contact](contact.md), [minimum](minimum.md), [follow](follow.md)의 재현 절차를 따른다. 병렬화 시 실행기의 마지막 인수로 0부터 시작하는 작업 번호와 총 프로세스 수를 전달하고 같은 단계의 분할 파일만 merge.py에 입력한다.

추가로 두 번째 처치 실험의 18R 결과를 실제 원정에 반영한 분기만 재실행했다. **이 분기에서만** AF·AF2는 18R의 결정을 뜻한다. 17R과 19R에는 A, 20R 이후에는 현행을 공통 적용한다. [carry.csv](carry.csv)의 분모는 각 목표 100개 출발이고 18R에 조건을 충족하지 못한 원정은 세 정책이 같아 A만 실행했다. [압축 원본](carry.jsonl.xz)은 seed, id, rows 구조를 사용한다.

```bash
node "$p/continue.mjs" "$q/second.jsonl.xz" > "$w/carry.jsonl"
python3 -B "$p/../ranged18/merge.py" "$w/carry.jsonl.xz" "$w/carry.jsonl"
xz -dc "$w/carry.jsonl.xz" > "$w/actual.jsonl"
xz -dc "$q/carry.jsonl.xz" | cmp - "$w/actual.jsonl"
python3 -B "$p/carry.py" "$w" "$w"
cmp "$w/carry.csv" "$q/carry.csv"
node "$q/qa/second-guard.mjs" | cmp - "$q/qa/second-guard.json"
```

추가 검산은 `python3 -B "$q/qa/carry-check.py" "$q"`로 한다. 18R을 제외한 개입과 20·30·60R 도달, 완주 및 같은 시드 손익을 재검사한다.
