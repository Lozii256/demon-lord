# v0.12.26 안정화 · 2026-12-22 KST

기준 cf85c4fe7cbb12e7c92ba3da16b866bd035fcc01 · REQ-245~250. R12 보류. 공개판 변경 없음.
HTML SHA256 ae559079798eb2e6478dac1ca1f63dbd42e0754760b1937fcb90272160d7f60f
Windows ZIP SHA256 efc1e6f9c12735996cdba703c2091a31677a3913551d84c60140fa44cc6390c8

## 검증 범위

- [브라우저 사례](browser.jsonl) · Chromium 156 PC 1280×720. 독립 검수에서 구간 저장을 주입했다. 두 난이도 모두 5R 수호·폭발하는 방벽 피해 34/159가 파멸로 표시되던 문제를 확인하고 수정 후 결과·재접속·상세에서 대조했다. 연구로 입힌 직접 피해는 합계에 이미 포함하며 별도 기여도는 내역이다. 기존 권능 피해가 합산된 옛 저장은 알 수 없는 세부 수치를 추정하지 않는다.
- 노드 저장 실패를 강제하면 안내와 기존 마석 15 유지, 재시도 후 5·분노의 불꽃 장착 유지. 서약·초기화도 같은 저장 경로다. 노말 39R 승리 알림과 병사 툴팁 8개 중 교차 4 → 0 ([수정 전](before.jsonl)).
- 첫 사용과 다음 장착 시점, 지역 첫 준비창의 연구 바로가기, 최종전 종료 안내 확인. 강화 평타 총 피해는 저격 포함이며 순증분이 아니다. 직접 피해, 회복, 보호막 및 제어는 연구별로 측정 가능한 값만 표시한다.
- [쉬움](4178002180.json) 30전 전승, 목숨 3, 마석 11. 21R 분노의 불꽃 장착과 30R 광폭. [보통](110.json) 58승 2패(18·55R), 목숨 2, 마석 29. 신규 원정 두 건, 고정 시드, 3배속·스킵 포함. 콘솔·페이지 오류 0. 저장 복원 3+7회. [기존 기록](../pc600/README.md)과 90개 라운드의 승패·시간·편성·자원 일치. 노말 15·35R은 바로 스킵과 위기 창 표시 순서에 따라 아끼기 기록 유무만 바뀌었다.
- [독립 엔진 비교](parity.json) 무노드 및 연구 15종 등 57장면 × 기록·생략 114쌍. 신규 안내·연구 보고 데이터만 따로 검증해 제외한 뒤 전투와 정산을 깊은 비교로 대조. 프레임 33,050개, 이벤트 23,089개 동일. npm test 220/220. 기존 권능 UI 회귀 통과. [오프라인 업데이트](upgrade.jsonl) 같은 경로에서 기존 HTML 저장 유지.
- 자동 조작이며 인간 체감, Windows 실기, 전체 600판 재실행은 포함하지 않는다.

## 재현

Node 24, playwright-core, CHROME 환경 변수에 Chromium 실행 파일 지정. 아래 임시 폴더는 빈 경로를 사용한다.

```sh
npm test
node build.mjs
node king/hand-ui.test.mjs
mkdir -p /tmp/base26
git archive cf85c4f -- '*.mjs' | tar -x -C /tmp/base26
node tools/qa26/parity.mjs /tmp/base26
node tools/qa26/stabilize.cjs dist/*.html
node tools/qa26/easy.mjs dist/*.html /tmp/stable-easy 4178002180
node tools/qa26/normal.mjs dist/*.html /tmp/stable-normal 110
```
