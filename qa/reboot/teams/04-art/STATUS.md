# 아트·UI 디자인팀

## R86-04-001 · 미착수 · 2026-12-24 KST

기준 B86 2c8d4919a347ba1aa130010198c5953d6e80e109 · 작업 브랜치 codex/reboot-team-04-art

qa/reboot/B86/UI-HIT-PROPOSAL.md와 이후 승인·시안부터 확인한다. 기존 시안을 재사용하고 부족한 부분만 보완한다. HIT·누적 피해·배율의 시선 흐름과 다중 대상 피해 숫자 겹침을 1280×720, 1600×900, 1920×1080에서 비교한다. HIT는 기존 liveHits 의미를 보존하고 표시 피해와 유효 피해를 구분한다.

시안·레이아웃·격리된 UI 프로토타입. 05와 콜아웃 위치를 조율한다. 승인 전 실제 아트·화면 교체 금지.

결과·검증·수신·인계 없음. [운영 규칙](../README.md)에 따라 시작 시 기록 추가.

## R86-04-001 · 진행 중 · 2026-12-24 KST
- 팀 브랜치: codex/reboot-team-04-art. B86 ZIP 검증 및 기존 제안 재사용, 3 PC 해상도 격리 평가. 공용 소스/아트/밸런스/공개판 변경 없음.
- 00 작업 배정 수신. 05에는 기존 콜아웃과 HUD 상단 영역 충돌 후보, 타격 시각 보존 조건을 검사 후 인계 예정. 승인되지 않은 UI 적용은 보류.
- [팀 요구 추적](https://github.com/Lozii256/demon-lord/blob/codex/reboot-team-04-art/qa/reboot/teams/04-art/TASKS.md).

## R86-04-001 · 검수 요청 · 2026-12-24 KST

- 기준 원본 B86 `2c8d4919`, 기존 UI 제안 `2518e011`; 제안 REQ-8605~8607 미승인 유지. 00의 B86 안정화 1차 기록 수신(기존 Chrome 9/9은 원본 게임 검증이며 이 HUD 시안 결과가 아님). 팀 작업 브랜치 `codex/reboot-team-04-art` HEAD `8f2ca3c751ed7382f85ef5cb83101a9543ec8c09`.
- [결과 커밋](https://github.com/Lozii256/demon-lord/commit/8f2ca3c751ed7382f85ef5cb83101a9543ec8c09) / [보고서·재현·다음 업무](https://github.com/Lozii256/demon-lord/blob/8f2ca3c751ed7382f85ef5cb83101a9543ec8c09/qa/reboot/teams/04-art/R86-04-001/REPORT.md) / [전후 이미지](https://github.com/Lozii256/demon-lord/blob/8f2ca3c751ed7382f85ef5cb83101a9543ec8c09/qa/reboot/teams/04-art/R86-04-001/comparison.jpg) / [3해상도 스트레스 시안](https://github.com/Lozii256/demon-lord/blob/8f2ca3c751ed7382f85ef5cb83101a9543ec8c09/qa/reboot/teams/04-art/R86-04-001/matrix.jpg).
- 수정 경로: 팀 전용 TASKS 및 R86-04-001/{REPORT.md,hud-core.js,run.cjs,preview.html,fixtures.json,results.json,run.log,source-integrity.log,b86-live-hit.log,comparison.jpg,matrix.jpg}. 원본 216개 dist 파일 변경 0, 게임 코드·에셋·저장·밸런스 및 공개판 변경 없음.
- 검증: 원본 ZIP SHA256 일치, Node v24.24.0 + Canvas 0.1.100, 20 시드·343전투·3,067이벤트. 1280×720/1600×900/1920×1080 모든 9,201 이벤트-해상도 조합의 HIT/배율/raw/대상값 보존, 단일 이벤트 정적 충돌/경계 위반 0. 기존 test-live-hit.cjs 1,432전투 exit 0. 합성 4·8·10자리 밀집 대상 4개 6쌍→0쌍. 시선 이동 중심 경로 근사 935→490px(1280). 안구 추적 아님.
- 미확인: 이 작업 환경 Chromium 실행 파일/Playwright 바이너리 없음. Canvas 정적 근사 렌더만 실행; 실제 브라우저 UI, 1/2/4배속의 동적 연속 이벤트/셰이크/콜아웃/마일스톤/청음과 preview.html 인터랙션은 미검증. 숫자 확대와 우측 레일 축소(이전 시안 대비 누적 48px)는 승인 대기.
- **05 수신 R86-05-001**: 레일 x39~97%, y11.9~20.6%; 일반 팝업 x60~97%, y33~51% / 보스 y26.8~36.8%; 기존 proc·cut-in 좌측 보존. 중앙 callout, 각인 팝업, peakTrack/300·500 색·폭발, 보스/대군, 4배속 동시 생존 팝업을 실제 엔진에서 교차 확인하고 z-index/예약 시각과 충돌 결과 회신. 기존 타격·음향 시각 유지. REPORT의 05 인계 조건 참조.
- **06 수신 R86-06-001**: 위 커밋의 격리 재현, 원본 B86과 동일 데이터·화면 경계 독립 확인. 실게임 3해상도·1/2/4배속, 실제 팝업 및 컷인 충돌, 피니시·각인·치명·마왕·두 보스의 검증 승인 전까지 PASS 승계 금지. 아직 실제 게임 통합 대상은 없다.
- **00 수신 R86-00-001**: 결과는 미승인 표시 전용 후보. 팀 공용 소스 배정·사용자 디자인 승인 이후 별도 통합 후보에서만 개발. 04 다음: 05 회신 및 브라우저 실기 검증→시안 확정 요청→승인 시 표시 전용 패치/06 재검수. 팀 간 중복 변경 금지.
