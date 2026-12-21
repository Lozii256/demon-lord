# 사제 전직 자동 탐색

> 2026-12-22 P13 적용 이후에도 아래 실험의 `current`는 구 개발판 일괄 ×0.34다. 실제 개발판은 `node tools/balance-search/split/run.mjs live easy-simple 52001 52001`로 주입 없이 실행한다. `python3 -B tools/balance-search/split/verify_live.py check`로 P13 전투 640건과 구 대조군 640건을 각각 점검한다.

v0.12.25 개발 전용 도구다. Node.js 24와 Python 3.11 이상을 사용해 저장소 루트에서 실행한다. 추가 패키지 설치는 필요 없다. 게임, 저장 및 배포 파일에 실험 수치를 쓰지 않는다.

## 결과 확인과 재현

```sh
node --test tools/balance-search/model.test.mjs
python3 -B tools/balance-search/test_score.py
python3 -B tools/balance-search/verify.py
```

마지막 명령은 [보관된 실험](../../docs/validation/v0.12.25/auto-search/README.md)의 ZIP 세 개를 임시 폴더에 풀어 해시, 표본, 점수, 선택, 별도 검증 결과를 다시 계산한다. 원정 자체를 다시 실행하려면 새 출력 폴더를 지정한다. 전체 실행은 CPU 시간을 많이 사용한다.

```sh
python3 -B tools/balance-search/auto.py ../new-results
```

1. `plan.json`의 배율 조합을 만들고 현행과 C를 대조군으로 추가한다. `model.mjs`는 각 Node 프로세스 안에서만 실제 엔진의 피해 배율을 대체한다. 대상 함수가 변경되면 실행을 중지한다.
2. `batch.py`와 `run.mjs`가 원정, `guards.mjs`의 전직 전후 전투, 기존 94편성 재전을 실행한다. 빈 폴더에서 시작해 원자료와 실행 계획을 단계마다 남긴다.
3. `score.py`는 원자료의 시드, 승패, 생명, 대조군, 전직 조건과 기준 기록을 검증한다. 안전 조건, 목표 이탈 점수, 후보 ID 순으로 정렬한다. 모두 실패하면 비교용 최저점 후보를 표시하고 `eligible=false`로 남긴다.
4. `auto.py`는 선정한 ID를 `selected.txt`로 고정한 후 별도 시드로 현행과 비교한다. `train.json`과 `holdout.json`의 `eligible`은 해당 단계 전직 검사 결과다. 목표 충족, 사람 플레이 검증, 적용 승인은 각각 따로 판단한다.

저장된 탐색 원자료를 재사용하면 `python3 -B tools/balance-search/auto.py ../new-validation --train-data ../unpacked-training`으로 검증만 재실행할 수 있다. 이미 열어 본 시드는 재현에만 사용한다. 새 가설을 검증할 때는 독립적인 새 시드와 가중치를 사전에 정한다. 각인 표본이나 과거 대조군이 바뀌면 `guards.mjs`와 `score.py`의 대응 검사를 함께 검토한다.

## 원격 실행과 출력 해석

[GitHub Actions](../../.github/workflows/balance-search.yml)는 해당 개발 브랜치의 계획 파일 변경 또는 수동 실행에 지정된 한 단계만 실행한다. 탐색은 `stage=train`으로 실행한다. `search-data`의 `results.json`에서 선정된 후보를 확인한 뒤 `stage=holdout`과 `selected`에 해당 ID를 기록해 검증한다. 저장소 권한은 읽기 전용이다.

이번 기록에서는 첫 후보 검증 중 17R 패배가 발생했다. `plan.json`에 `recheck`가 있으면 분산 실행기 `cluster.py`는 이미 확정한 차선 후보와 신규 시드를 사용한다. 첫 후보용 `auto.py`와 `batch.py`는 이 추가 항목을 무시한다. 새 기본 탐색·검증을 수행할 때는 `recheck`를 제거한다. `cluster.py`를 인수 없이 실행하면 작업 목록을 표시한다. 각 작업에 `python3 -B tools/balance-search/cluster.py 작업ID 출력폴더`를 실행하고 같은 출력 폴더로 `collect`를 실행하면 집계한다. `verify`는 저장된 결과를 바꾸지 않고 비교한다. 추가 시험의 `results.json`에 있는 `eligible`은 기존 41001 계열 전투에만 해당한다. 신규 45001 계열 검증과 함께 보려면 `guards.json`의 `holdout`과 `fresh`를 모두 확인한다.

최초 탐색은 집계기 추가 전이므로 원자료를 내려받아 동일한 집계기로 처리했다.

- `reports[].values`는 목표별 관측값, `gaps`는 목표 구간까지의 거리, `score`는 가중 합이다. 94편성 피해 점유율은 탐색에서만 사용해 단계 간 점수를 직접 비교할 수 없다.
- `details.byGroup`은 [승리, 전체], `details.boss20/40/60`은 [손 사용 후 패배, 도달], `changes`는 현행 대비 [승→패, 패→승]이다. 고정 목표 편성은 원정 중 실제 완성 여부와 구분한다.
- `guard.drops`는 첫 평타 또는 60초 누적 피해가 줄어든 전직 비교 수다. `flipped`는 17·19R 전투 승→패 목록, `plague`는 5표적 역병형 누적 피해 [현행, 실험]이다.
- 원정의 `boss`는 [라운드, 공격 사제 피해, 아군 피해, 손 피해, 치유, 흡수, 전열 전사, 목표 편성 일치]다. `replay.csv`는 기존 경로에서 60R만 재실행한 결과다.
