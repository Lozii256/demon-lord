# v0.12.25 R9 · 전투 연출 성능 검증 · 2026-12-22 KST

기준 765b1340d9208960be3431c2bbecbec7299b223c. 보스 체력바 구조를 재사용하며 이름·체력·최대치·보호막 변경을 구분한다. 상태 아이콘, 시계 및 숨김 속성의 중복 쓰기를 줄였다. 체력바 충돌 검사, 전투 판정·배속·타이밍·음향은 그대로다.

## 측정

1280×720 헤드리스 Chromium, 시드 93002 four12, 소리 끄기, 효과 켜기. profile.jsonl 사전 조사 후 measure.jsonl에서 조건마다 R8, R9, R9, R8 순으로 별도 브라우저 페이지를 열었다. 같은 조건에서 모든 전투 기록 해시가 같았다. 보스 대화 후 전투 진입부터 결과창까지 측정했다. 95백분위는 각 실행의 렌더링 프레임 간격 95백분위를 평균한 값이다. DOM 변경 횟수와 초 단위 스크립트 시간은 서로 다른 지표다.

| 조건 | 보스 바 전체 재생성 R8→R9 | 상태 기호 변경 R8→R9 | 프레임 간격 p95(ms) R8→R9 |
|---|---:|---:|---:|
| 3R ×3 | 0→0 | 159→16 | 33.3→25.1 |
| 10R ×3 | 143.5→0 | 382.5→21 | 33.4→33.3 |
| 10R ×1 | 173→0 | 432.5→21 | 25.05→33.3 |

보스 바 전체 재생성은 기존 대화창에 최초 생성한 이후의 횟수다. 개별 텍스트가 바뀌는 경우는 유지한다. 3R 숨김 속성 변경은 평균 397.5→82회였다. 초기 10R 1배속은 스크립트 시간도 0.931→1.0735초로 증가해 별도 재검증 대상으로 두었다. 측정 환경과 표본 수를 고려해 전체 FPS 향상으로 해석하지 않는다.

## 독립 QA

base.jsonl과 final.jsonl, 양쪽 각 4회. 5R 보호막, 10R 1·3배속, 스킵·탭·다시보기·재로드. R9 보스 표시 311표본 중 보호막 42표본 포함. 이름과 게이지 폭, 체력, 보호막이 엔진 기록과 일치했다. 화면 시계 반올림 오차 ±1틱 허용. 승패·시간·자원·기록 해시 유지. Windows 실기 및 사람 체감 미검증.

## 종합 회귀

- layout.jsonl 2·18·20R, 1·3배속, 폭 1280·1600의 12조건 2874프레임. 체력바끼리, 숫자끼리, 체력바와 숫자의 겹침 0. 18R 버튼 가림 1176표본이 있어 controls.jsonl에서 대화창이 열린 구간을 제외하고 재검사했다. 792프레임, 2116개 버튼 표본 중 가림 0.
- impact.jsonl 1444프레임 피해 266·회복 71·보호막 7건, critical.jsonl 771프레임 피해 165·치명 강조 6건 일치. cast.jsonl 14R 시험 편성 3배속 6계열 문양 90/90건. fall.jsonl 180ms 지연 모의 실행에서 8명 중 6명은 본체 퇴장, 2명은 잔불 확인.
- audio-parallel.jsonl 동시 부하 검사에서 일반·강타·치명은 관측했으나 11R 3배속 보호막 독립음이 관측되지 않아 4종 검사 실패. 53·57틱을 한 화면에서 묶어 처리했고 189틱 직전에 일반음이 있었다. 기존 프레임당 한 소리 및 75ms 제한과 관련될 수 있으며 이 실행으로 원인을 단정하지 않는다. 사운드 로직은 이번 변경에서 유지했다.
- regression.txt npm test 199개, unit.txt 관련 22개 통과. 패키지 SHA는 package.txt, R8에서 R9로 저장 호환은 update.json 참조.

## 재현

CHROME 환경 변수에 Chromium 실행 경로, OLD에 R8 HTML 경로를 지정하고 저장소 루트에서 실행한다.

```sh
node build.mjs
NEW=dist/Demon-Lord-v0.12.25.html
node tools/performance/measure.cjs "$OLD" "$NEW" "$NEW" "$OLD"
BOSS_ONLY=1 node tools/performance/measure.cjs "$NEW" "$OLD" "$OLD" "$NEW"
node tools/performance/verify.cjs "$NEW"
node tools/health/qa.cjs "$NEW"
node tools/health/controls.cjs "$NEW" 18
node tools/impact/verify.cjs "$NEW"
node tools/critical/verify.cjs "$NEW"
node tools/fall/jump.cjs "$NEW" --slow
node tools/cast/verify.cjs "$NEW" --solo
node tools/contact/verify.cjs "$NEW" --serial
python3 tools/performance/check-all.py docs/validation/v0.12.25/performance
```

### 10R 1배속 재측정

repeat.jsonl에서 순서를 R9, R8, R8, R9로 바꿨다. 이때 p95 평균은 R8 33.40ms, R9 33.35ms였고 50.1ms 초과 간격은 양쪽 모두 평균 9개였다. 첫 비교를 포함해 각 4회 전체로는 29.225→33.325ms, 긴 간격 6.5→7.5개, 스크립트 실행시간 1.2515→1.2051초, 상태 기호 쓰기 422.75→21회였다. 화면 갱신 횟수 감소는 재현됐으나 지연 개선은 미확인이다. 추가 최적화는 Windows 실제 환경의 느린 프레임을 먼저 측정한다.

### 음향 단독 재검사

audio.jsonl에서 같은 6조건을 순차 실행했다. 발동 구간에 맞는 103건(일반 77, 강타 16, 치명 9, 보호막 1)을 확인했다. 스킵·음소거 0건, 정지 중 신규 재생 없음. audio-parallel.jsonl은 동시 부하에서 보호막 독립음 관측 실패를 보존하는 자료이며 check-all.py의 음향 통과 범위는 순차 검사뿐이다. REQ-235는 별도 추적한다.
