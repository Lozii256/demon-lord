# 사제 전직 2차 탐색

> 2026-12-22 P13 적용 이후에도 아래 실험의 `current`는 구 개발판 일괄 ×0.34다. 실제 개발판은 `node tools/balance-search/split/run.mjs live easy-simple 52001 52001`로 주입 없이 실행한다. `python3 -B tools/balance-search/split/verify_live.py check`로 P13 전투 640건과 구 대조군 640건을 각각 점검한다.

현행 및 P13을 대조군으로 사용한다. 아군 주사위 비신화 공격 사제의 2성 직업 1과 3성 직업 3·4를 분리했다. 실험은 Node 프로세스 안에서만 동작한다. 보스, 보상, 치유와 게임 원본을 바꾸지 않는다.

## 사전 선택 규칙

- 2성 평타와 3성 평타·기타·특정 효과를 20가지로 조합한다. 2성 기타 0.20, 특정 효과 0.48, 역병형 중독 0.34는 P13을 따른다. 2성 0.56은 과거 표본의 첫 전직 하락 경계다. 각 3성 배율에 두 개의 2성 평타를 대응시켜 2성 효과를 분리한다.
- 1차의 33001·41001·45001 계열 전투 3묶음을 모두 다시 확인한다. 각 묶음에서 전직 전후의 첫 평타 또는 누적 피해 하락, 현행 대비 17·19R 고정 전직 후 승→패, 현행 대비 역병형 5표적 합계 감소 중 하나라도 있으면 탈락한다. P13 대비 차이도 별도 보고한다.
- 1차 목표와 가중치를 유지한다. 난이도·정책 6종 완주율, 노멀 고정 20편성 목표의 20·40R 조건부 패배율은 각 1%p, 노멀 단순·일반 종료 중앙값은 각 1R 이탈당 1점이다. 60R 기존 94편성의 공격 사제 피해 비중은 20.3%에서 1%p 멀어질 때마다 4점이다. 전직 검사 통과 후보 중 점수가 가장 낮은 조합을 고르고 동점은 ID 순이다. 모두 탈락하면 최저점 후보를 진단만 한다.
- 51001부터 정책당 20판, 고정 목표당 4판으로 탐색한다. 첫 후보를 고정한 뒤 52001~52100에서 현행·P13·선정 후보를 같은 조건으로 검증한다. 탐색에서 2개만 전직 검사를 통과해 독립 데이터 공개 전 나머지 1개도 보조 비교 대상으로 등록했다. 최초 선정 ID를 검증 결과로 교체하지 않는다. 53001~53016은 전직 검증용이다. 후속 원정 점수에는 이미 사용한 94편성을 다시 넣지 않는다. 쉬움 단순 30R 도달자의 전투 직전 진형·마왕의 손 개별 실험은 순위에 넣지 않는다.

## 실행과 재검산

Node.js 24와 Python 3.11 이상에서 저장소 루트를 작업 디렉터리로 사용한다. 이 도구와 별도 검산 코드는 최적화 옵션 없이 실행한다.

```sh
node --test tools/balance-search/model.test.mjs tools/balance-search/split/*.test.mjs
python3 -B tools/balance-search/test_score.py
python3 -B tools/balance-search/split/verify2.py
```

위 검산 명령은 [보관 원자료](../../../docs/validation/v0.12.25/split-search/README.md) 두 묶음의 해시와 시드, 첫 탐색의 현행·P13 전투 및 재전 파일을 대조한다. 이어 점수와 선정 후보를 다시 계산하고 독립 검증 후보가 고정됐는지 확인한다. 30R 관측 원정의 결과가 원래 봇의 결과와 다르면 실패한다.

실제 엔진을 다시 실행할 때는 [워크플로](../../../.github/workflows/priest-split.yml)에서 `plan.json` 한 단계씩 실행한다. 분산 실행은 저장소 읽기 권한만 사용한다. 로컬 실행은 다음과 같다. `plan.json`의 `stage`를 `train`으로 두고 `selected`는 제거한다. 새 폴더를 사용하고 두 단계의 원자료를 섞지 않는다.

```sh
T=tools/balance-search/split
run_split_stage() {
  mkdir "$1" || return 1
  cp "$T/plan.json" "$1/plan.json" || return 1
  python3 -B "$T/batch2.py" > "$1/jobs.json" || return 1
  python3 -c 'import json,sys; print(*json.load(open(sys.argv[1]))["job"],sep="\n")' "$1/jobs.json" > "$1/jobs.txt" || return 1
  while read -r job; do
    python3 -B "$T/batch2.py" "$job" "$1" || return 1
  done < "$1/jobs.txt"
}
run_split_stage ../new-training &&
python3 -B "$T/freeze.py" ../new-training ../new-choice
```

`freeze.py`는 `train.json`과 검증용 `plan.json`을 생성한다. 생성된 계획에서 후보를 변경하지 않고 아래 명령으로 비교한다. 원격 변경과 배포는 하지 않는다.

```sh
cp ../new-choice/plan.json "$T/plan.json" &&
run_split_stage ../new-validation &&
python3 -B "$T/score2.py" ../new-validation ../new-choice/holdout.json &&
python3 -B "$T/diagnose.py" ../new-validation ../new-choice/easy.json
```

- `reports[].guards`는 현행 보존 조건과 P13 대비 변화를 별도로 제시한다. `safe`는 해당 단계의 전직 검사에만 해당한다. 원정 손실과 기존 목표 달성은 별도로 확인한다.
- `changes`와 `vsP13`은 정책·목표 편성별 [승→패, 패→승]이다. `details.byGroup`은 [완주, 전체], 보스 지표는 [패배, 도달]이다. 2성과 3성 배율이 같은 s12는 내부 대조점이다.
- `trace.jsonl`은 20·21·30R 전투 직전 상태, 기본 전투, 진형만 바꾼 전투와 원래 진형에서 가능한 다른 손의 승패를 기록한다. `at21`은 21R 준비까지 포함한다. `abs`는 유닛 성장 수치의 합, `xp`는 현재 남은 경험치 합이다. 누적 획득 경험치로 해석하지 않는다.
- 원정은 30R 도달 전 패배를 포함한다. 진형·손 비교는 30R 도달자만 포함한다. 진형은 일반 봇의 배치와 단순 봇의 첫 손 선택 정책을 결합한다. 실제 위기가 달라지면 손 발동 자체도 바뀔 수 있다. 다른 손의 성공은 가능한 선택을 사후에 모두 확인한 상한이다.
