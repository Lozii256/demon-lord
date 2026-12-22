# 원자료와 재현 방법

2026-12-22 KST · Node v24.24.0, Python 3, xz. 저장소 루트에서 실행한다. 게임 소스와 봇 모듈은 d7945db와 동일하다. 연구 스크립트가 Node 모듈 로딩 중 준비 상태를 복사하거나 해당 프로세스에서만 봇의 선택을 바꾼다. 시뮬레이션은 게임의 R.start, 위기 선택, R.resumeBattle, R.settle과 실제 육성 절차를 사용한다. 준비본 재전은 정산하지 않는다.

## 원자료에서 집계표 다시 만들기

```bash
set -e -o pipefail
p=docs/validation/v0.12.25/four12
w=$(mktemp -d)
for k in base pure back goals transition replay contact; do
  xz -dc "$p/$k.jsonl.xz" > "$w/$k.jsonl"
done
python3 "$p/compare.py" "$w"
python3 "$p/early.py" "$w/goals.jsonl" > "$w/early.csv"
for k in waves replays campaigns early contact; do
  cmp "$w/$k.csv" "$p/$k.csv"
done
node "$p/roles.mjs" | cmp - "$p/roles.json"
```

- [기본 200원정](base.jsonl.xz)에는 전 라운드 상세 기록이 있다. 앞 100개 행은 이전 GitHub 실행 50944266072의 final-comp-four12-normal-1·51 두 파일을 순서대로 이어 붙인 SHA256 `e67a04c3af08d6e27865301858d894101d90029ad1cf7a017493951d3212e16f`와 대조한다. 이전 2,600판 전체를 이번 원정 수에 더하지 않는다.
- [전직 400원정](pure.jsonl.xz)은 비신화 1성→2성 선택을 바꾼다. heal1은 치유 전직 동료가 0명일 때만 치유, mage는 다크엘프 첫 전직에 메이지를 고른다. promotions는 라운드, 병사 ID, 종족, 해당 시점의 기본 선택, 실제 선택이다. [후방 배치 200원정](back.jsonl.xz)은 4·4를 완성한 17~19R만 기존 배치 순으로 뒤쪽 두 열에 놓는다. 같은 시드라도 패배나 육성 판단이 바뀌면 뒤 라운드는 달라진다.
- [6조합 1,200원정](goals.jsonl.xz)은 해골·다크엘프·사제·뱀파이어·데몬 순 5자리 목표다. 예를 들어 24200은 해골 2·다크엘프 4·사제 2다. 실제 17~20R과 목표 완성 정보를 보관했다. [전환 200원정](transition.jsonl.xz)은 20R까지 24200, 이후 04400을 목표로 한다. after 각 행은 라운드, 실제 편성, 근접 수, 최종 승리, 권능 전 승리, 권능 선택 순이다. 21R 이후에 04400이 성립한 첫 시점을 기록한다. 이 원정의 17~20R exact는 당시 목표 24200 기준이다.
- [준비본별 대조](replay.jsonl.xz)는 423개 기본 전투와 배치 400×3, 직업 358×3으로 총 2,697회다. roster 순서는 ID, 종족, 희귀도, 성급, 전직, 레벨, 칸이다. sk0·1·2는 두 해골 중 파이터 수다. [18R 접촉 기록](contact.jsonl.xz)은 위 표본 중 127개를 4조건씩 다시 재생한 508회다. 피해는 최초 적 근접 병사 ID의 피해 이벤트를 대상으로 100틱까지 합산한다. 사망은 원인을 제한하지 않고 나머지 여섯 명의 첫 사망 시각을 본다. 새 독립 표본으로 세지 않는다.
- CSV의 seedStart는 1, 71001 및 합계 all이다. 전투에서 front는 사거리 2 미만, tanks는 king/tactics.mjs의 방어 전열 조건이다. 권능 전열 붕괴 판정은 가장 앞 열에 놓인 병사를 따른다. before는 개입 전 결과다. 공격 피해 합계에 권능이 포함될 수 있어 early.csv는 병사 피해도 별도 표기했다.
- 기본 원정·전직·배치·6조합·전환 실험에서 사용한 시드는 각 200개다. 여러 정책이 같은 시드를 공유한다. 새 시드에서 확인한 뒤 추가로 정한 후방 배치와 전환 방식은 탐색 결과로 해석한다.

## 엔진 재실행

```bash
set -e -o pipefail
p=docs/validation/v0.12.25/four12
w=$(mktemp -d)
for i in 1 71001; do
  node "$p/baseline.mjs" "$w/prep" "$i" "$((i+99))"
done > "$w/base.jsonl"
node "$p/replay.mjs" "$w/prep" > "$w/replay.jsonl"
node "$p/contact.mjs" "$w/prep" "$w/replay.jsonl" > "$w/contact.jsonl"
for k in pure back goals transition; do
  node "$p/$k.mjs" > "$w/$k.jsonl"
done
for k in base pure back goals transition replay contact; do
  xz -dc "$p/$k.jsonl.xz" | cmp - "$w/$k.jsonl"
done
python3 "$p/compare.py" "$w"
```

실제 실행에서는 일부 작업을 나눠 처리했다. 6조합은 3개 작업에서 수집한 167행을 보존하고 6개 작업으로 남은 1,033행만 실행했다. goals.mjs의 목표 순서와 오름차순 시드로 합치고 누락 및 중복을 검사했다. 독립 QA의 재현용 표본은 위 실험 횟수에서 제외했다.

## PC 브라우저 검증

Node에서 playwright-core와 한글 글꼴, Chromium을 사용할 수 있는 환경에서 앞 단계의 준비본으로 실행한다. 새 브라우저에 준비 사본을 넣고 개발판 단일 HTML로만 응답하게 한다. 사용자 프로필과 외부 서버는 사용하지 않는다.

```bash
node build.mjs
CHROME=/usr/bin/chromium node "$p/browser.mjs" "$w/prep" "$w/shots" dist/Demon-Lord-v0.12.25.html
```

원본 HTML SHA256은 `9677f6f16e9e7e9825017c8ba20c00d16cf34df81e7910d90e3c9f5cd14ab47e`다. [브라우저 기록](browser.json)에 첫 실행의 장면 8개 해시와 실제 비교값을 보관했다. 대표 화면 1장을 포함했다. 전투 중 캡처 시점과 환경에 따라 이미지 해시는 달라질 수 있다.
