# 게임 기획팀

## R86-01-001 · 미착수 · 2026-12-24 KST

기준 B86 2c8d4919a347ba1aa130010198c5953d6e80e109 · 작업 브랜치 codex/reboot-team-01-design

DemonLord-100F-Growth-v1.0.md, DemonLord-Node-v1.3.md, DemonLord-Sets-v2.1.md와 B86 구현을 대조한다. 21~30층 첫 확장에 필요한 전직, 보상, 계승, 실패·재시작 규칙의 충돌표를 만들고 28개 직업과 20시간 성장 목표의 연결을 검토한다. 확정안·제안·미결정을 표시한다.

기획 문서와 수락 기준. 02에 데이터 요구사항, 03에 검증할 가설 전달. 실제 엔진·수치 변경 금지.

결과·검증·수신·인계 없음. [운영 규칙](../README.md)에 따라 시작 시 기록 추가.


## 2026-12-24 KST · 진행 중
R86-01-001 착수. B86 실제 최신 기록 2518e011, 독립 팀 브랜치 기준 8c3e8a22. 100F 성장·노드·세트 원안과 B86 구현 대조 및 21~30층 충돌표·수락 기준 작성. 공용 게임 소스 및 공개판 변경 없음.

## 2026-12-24 KST · R86-01-001 기획 검토 완료 / 검수 요청
- 기준 B86 원본 2c8d4919a347ba1aa130010198c5953d6e80e109, 개발 기록 2518e011e6e3b4b91319f006378bd246e532f7c6. 본편 v0.12.27/공개 B80 그대로.
- **산출물 커밋 dd04b1c6d0de934c9e2d000d2a3c8d55a1b2d5fc** (codex/reboot-team-01-design). [기획 충돌표](https://github.com/Lozii256/demon-lord/blob/dd04b1c6d0de934c9e2d000d2a3c8d55a1b2d5fc/qa/reboot/teams/01-design/R86-01-001/REVIEW.md), [02·03·00·06 인계](https://github.com/Lozii256/demon-lord/blob/dd04b1c6d0de934c9e2d000d2a3c8d55a1b2d5fc/qa/reboot/teams/01-design/R86-01-001/HANDOFF.md), [검증 근거](https://github.com/Lozii256/demon-lord/blob/dd04b1c6d0de934c9e2d000d2a3c8d55a1b2d5fc/qa/reboot/teams/01-design/R86-01-001/VALIDATION.md), [작업 목록](https://github.com/Lozii256/demon-lord/blob/dd04b1c6d0de934c9e2d000d2a3c8d55a1b2d5fc/qa/reboot/teams/01-design/TASKS.md).
- 충돌 D01~D10, 28개 직업 계보, 20시간 목표 및 21~30 경계 설계(제안). 실엔진 seed1003에서 구간 누적 S vs 20 보스 D로 수상자 차이 재현. seed1002 패배 및 21 변조 복원 거부 확인. dist 216/216, B86 19/19·앱 테스트 PASS(모의 UI·음향; 실브라우저 미실행). 원격 6개 산출물 왕복 일치; 독립 QA 미확인.
- 02 데이터 계약 및 AC01~08, 03 H1~H6 동일 시드 실험 의뢰. 00의 D01~D06 우선 승인 결정 및 06 독립 검수 요청. GitHub로 인계 기록, 상대팀 수신 확인 전. 실제 구현/수치/공개판과 공용 확정문서 변경 없음.
- 다음 후보 R86-01-002: 00 승인/수신 대기, 전직/레거시 호환·20/25/30 보상·21 재시작 및 신규 진형과 보스 방향 결정을 반영. 21~30 구현·실측 20시간 미검증; P1 노드/세트 연동 이후 승인.
