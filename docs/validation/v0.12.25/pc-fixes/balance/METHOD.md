# P13 유지 후 근접 이동 수정 비교 · REQ-120

## 범위

- Node 24.24.0, Python 3.12. 개발 기준 `a413d65e280eac139a213fdf13a36118d72822a3`의 Git 원본과 그 사본에 `battle.mjs`, `king/highlights.mjs`를 교체한 버전을 비교했다. UI 변경이 승패에 섞이지 않도록 분리했다.
- `battle.mjs`의 SHA256은 전 `2e2266ffb6e1f1e4940cb8fca6232cc367c629ea08287e12452764f2ea6af586`, 후 `6fb55dbac60f45634e372bc06717d80ee93dbf8c9d67c8d7d3f3a37067dcc032`이다. 결과 표시 모듈의 SHA256은 `7806e0afe439051245d2cffb7cf67d548b766824203833b6c39dea9c6a3d453b`이다. 중간 개발안은 주 비교에서 제외했고 전체 진영 이동안의 전직 부작용만 별도 보관했다.
- 기존 `tools/balance-search/split/run.mjs live`가 실제 전투를 실행한다. 탐색 도구의 실험 배율 주입은 사용하지 않았다. P13, 보스와 보상 등 수치를 유지했다.
- 양쪽 각각 400원정. 0노드·서약 없음. 기존 검증 묶음은 52001, 별도 묶음은 61001부터 시작한다. 묶음별 쉬움 단순 100시드, 쉬움 일반·숙련과 보통 단순·일반·숙련 각각 20시드다. 양쪽은 같은 정책과 시드로 시작한다. 버전 간 승패가 달라지면 이후 보상·성장·전장도 달라질 수 있다. 30R 결과는 그 차이를 포함한다.
- 별도로 53001~53016 전직 검사 1,280전씩과 기존 고정 60R 94편성 재전씩을 비교했다. 60R은 기존 1~59R의 경로를 고정한 실험이다. 원정 수에 중복 집계하지 않았다. 기존 52001 묶음 200건과 수정 전 전직·60R 출력은 보관된 P13 원자료에서 이름만 live로 통일해 행별 대조했다.
- 20·30R에 도달하면 마왕의 손 결정 뒤 정산 직전 사본으로 전투를 기록 모드에서 한 번 더 실행한다. 승패·전투 시간·병사 통계·처치·첫 사망이 원래 스킵 실행과 동일해야 한다. `observe.mjs`는 봇 호출부에만 관찰 코드를 넣으며 전투 로직과 실제 진행 데이터는 보존한다.
- 봇은 초기 전투에서 패배가 예상될 때만 권능에 개입한다. 인간 플레이 난이도와 구분한다. 표본이 작은 보통·일반·숙련 측정은 탐색적 비교다. 후보 수치 선정이나 적용은 포함하지 않는다.

## 자료 해석

- `summary.json`의 campaigns는 정책·시드 묶음별, combined는 두 묶음 합산이다. losses는 라운드별 패배 수, endLoss는 해당 라운드에서 완주에 실패해 종료한 수다. boss는 해당 라운드에 도달한 원정만 포함한다. 보통 30R은 최종전이 아니다.
- frontMelee는 각 전투 시작 시 가장 앞 열에 선 사거리 2 미만 병사의 출전 횟수, frontNoAttack은 이 중 ‘공격’ 이벤트가 0번인 경우다. 조기 전사 등 가능한 원인이 있어 공격 0건을 전부 사거리 오류로 간주하지 않는다. survivedNoAttack은 끝까지 생존하면서 공격 0인 경우다.
- 전투 damage와 직업 피해는 파멸을 제외한다. hand에 분리했다. attackPriestShare는 등급 4를 제외한 사제 직업 1·3·4의 누적 피해를 전체 아군 누적 피해로 나눈 값이다. fixed60.share만 기존 목표 20.3%와 같은 정의인 손 포함 비중이며 fixed60.noHandShare는 손 제외 비중이다. 20·30R 수치를 60R 목표와 직접 비교하지 않는다.
- `classes.csv`는 난이도·정책, 라운드, 종족·직업·성급·신화 여부별 누적 수치다. 종족 번호는 해골 0, 다크엘프 1, 사제 2, 뱀파이어 3, 데몬 4다. 같은 직업 번호라도 종족에 따라 역할이 다르다. attacks는 ‘공격’ 이벤트 수로 일부 원거리의 연발도 집계한다. sumLevels는 실제 병사 성장 레벨(abs)의 합계다.
- `runs.tar.xz` 내부 result-before와 result-boss 폴더에는 정책·첫 시드별 원정, 20·30R 관측(-boss), 전직(new), 고정 60R(replay) 자료가 있다. 관측 roster 배열은 병사 ID, 종족, 직업, 성급, 등급, 성장 레벨, 위치, 최전열 여부, 사거리, 공격 수, 생존, 손 제외 피해, 손 피해, 회복, 받은 피해, 흡수, 전사 시각 순서다.

## 재현

저장소 루트에서 P에 이 문서가 있는 폴더의 절대경로를 넣어 실행한다.

```bash
set -e -o pipefail
W=$(mktemp -d)
tar -xJf "$P/runs.tar.xz" -C "$W"
python3 -B "$P/compare.py" report "$W/result-before" "$W/result-boss" | cmp - "$P/summary.json"
python3 -B "$P/compare.py" classes "$W/result-before" "$W/result-boss" | cmp - "$P/classes.csv"
```

전투 자체를 재실행할 경우 위 자료와 별개로 각각 새 출력 경로를 사용한다. 아래는 해당 수정 버전의 저장소 루트에서 시작한다.

```bash
mkdir "$W/base" "$W/final"
git archive a413d65e280eac139a213fdf13a36118d72822a3 | tar -xC "$W/base"
cp -a "$W/base/." "$W/final/"
cp battle.mjs "$W/final/"
cp king/highlights.mjs "$W/final/king/"
sha256sum "$W/base/battle.mjs" "$W/final/battle.mjs"
(cd "$W/base" && python3 -B "$P/compare.py" run "$W/fresh-base")
(cd "$W/final" && python3 -B "$P/compare.py" run "$W/fresh-final")
python3 -B "$P/compare.py" report "$W/fresh-base" "$W/fresh-final" | cmp - "$P/summary.json"
```

## 채택하지 않은 일반전 적용안

직전 중간본 `04cea8ed574c9c13ada0d06cff7fc78fe87a130b8f7a5ea47f761d130dded494`은 보스 이외의 적도 접근하게 했다. 이 중간본의 전직 시험 1,280건과 문제 사례만 `runs.tar.xz`의 rejected에 보관했다. 중단한 일반전 적용안의 원정 결과를 최종 비교에 섞지 않았다. `rejected/summary.json`은 기준과 이 중간본의 전직 검사이며 `summary.json`의 기본 비교와 구분해야 한다.

- 단일·밀집 표적 전직 384쌍은 첫 공격 또는 60초 누적 피해 하락 0건이었다. 17·19R 고정 편성에서 전직 후 384쌍 중 14건이 승리에서 패배로 바뀌었다. 19R 시드 53007이 12건이고 17R 53002와 19R 53009가 각각 1건이다.
- 14쌍 모두 양 버전에서 첫 아군 전사 시점이 같았고, 일반전 적용안에서 적 근접 공격 횟수와 피해 합계가 늘었다. 19R의 53007 일반 이단심문관 편성은 16.30초에 스켈레톤 나이트가 쓰러진 뒤, 적의 짧은 무기가 버서커를 목표로 중앙선에 머무는 상황이 달라졌다. 전투 전체에서 적 근접 공격이 72→116회, 피해가 2,707→5,341로 늘었다. 이 사례를 근거로 보스와의 거리 문제로 수정 범위를 제한했다.
- `trace.mjs`는 전직 시나리오 빌더를 호출해 각 결과가 원자료와 같은지 확인하고, 근접병 위치와 공격 횟수를 추출한다. blocked는 중앙 기준점에서 대상과 세로 차이가 0.36 이내이고 속박·기절 없이 상대 근접병과 자기 사거리+0.12보다 떨어진 프레임 수다. 모든 프레임이 이동 버그라는 판정은 아니다.
- 아래 코드는 위 기준 복사본과 압축 원자료를 활용해 기각안 자료를 따로 검증한다. 실제 저장소에 패치를 적용하지 않는다.

```bash
cp -a "$W/base" "$W/general"
(cd "$W/general" && git apply "$W/rejected/movement.patch")
(cd "$W/general" && node tools/balance-search/split/run.mjs live new) | cmp - "$W/rejected/new.jsonl"
(cd "$W/base" && node "$P/trace.mjs" "$W/rejected/summary.json" "$W/result-before/new.jsonl") | cmp - "$W/rejected/before.json"
(cd "$W/general" && node "$P/trace.mjs" "$W/rejected/summary.json" "$W/rejected/new.jsonl") | cmp - "$W/rejected/general.json"
```
