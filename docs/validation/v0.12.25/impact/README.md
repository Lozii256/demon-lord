# 전투 연출 검증 · 2026-12-22 KST

기준 2f23be75998933d6f41d7b7e5705ff24c1f055a5 · 개발판 v0.12.25 R3. HTML 및 ZIP 해시는 package.txt 참조. 전투 이벤트를 재생할 때만 표시한다.

- 독립 Chromium 자동 검수. 보통 6·11R 1·3배속과 6R 효과 끄기 및 모션 감소, 총 6회 771프레임. 관측한 피해 228, 회복 69, 보호막 7건의 대상과 시점 일치. 두 제한 설정에서 새 효과 0건. 종료 잔여 및 오류 0건. 11R 동시 흡수와 회복 포함. 모든 이벤트의 육안 인지를 보장하지 않는다.
- final-layout.jsonl 2·18·20R 두 화면 폭 1280/1600, 두 배속 총 12조건 1811프레임에서 체력바·숫자 충돌 0. 18R 3배속 버튼 가림 표본 232건은 별도 조작 검토 대상.
- restart.json 60R 종료·재시작, update.json 이전 HTML에서 2R 진행 후 재실행 및 교체 시 저장 해시 동일. 오프라인 Chromium 자동화이며 R3 Windows 실기와 사람 체감은 미확인.
- regression.txt 초기 구현 npm test 199 통과. 보스 예고 우선 및 종료 정리 보완 후 tests.txt 관련 27 통과.

저장소 루트에서 CHROME 환경 변수에 Chromium 실행 경로를 지정한다.

```sh
node build.mjs
node tools/impact/verify.cjs dist/*.html > /tmp/impact-run.jsonl
python3 tools/impact/check.py /tmp/impact-run.jsonl
node tools/health/qa.cjs dist/*.html
node tools/pc-route/restart.mjs dist/*.html /tmp/restart.json
```
