# 나쁜 용사, 착한 마왕 — 개발 시작점 (main)

**main은 v0.8.9의 과거 소스다. 여기서 현재 게임을 수정하거나 구 기획으로 되돌리지 않는다.**

2026-12-22 확인된 최신 개발 기준은 `codex/demon-lord-v0.12.22`이며, 지속 개발 규칙이 커밋 `7e5d02bec2c9d20b1e2f0e89a1fe431bc411b405`에 추가되었다.

1. 현재 작업과 원격 브랜치를 확인한다. 로컬이면 `git status --short --branch`, `git fetch --prune origin`, `git branch -r`를 사용한다. 변경이 있는 작업 트리는 보존한다.
2. `codex/demon-lord-v*` 중 숫자 버전과 실제 커밋/사용자가 지정한 작업 버전을 확인해 최신 개발 브랜치를 선택한다. 예전 릴리스/main에서 다시 구현하지 않는다.
3. 선택한 브랜치의 루트 AGENTS.md와 docs/PROJECT_STATE.md, TASKS.md, GAME_DESIGN.md, BALANCE.md, CHANGELOG.md, TEST_PLAN.md를 먼저 읽고 해당 브랜치 규칙을 따른다.
4. 신규 작업은 최신 확인된 소스 HEAD(관리 파일 포함)에서 분기하고 사용자 요구를 각각 등록·검수·실제 테스트한다. 기존 기능, 저장, 공개 버전은 유지한다. 테스트하지 않은 것을 완료 처리하지 않는다.
5. main 코드 및 과거 공개본은 사용자 명시 지시 없이는 변경하지 않는다. 이후 버전의 실제 개발 기준은 최신 원격 브랜치/기획 기록을 통해 확인한다.

[확인된 v0.12.22 개발 규칙](https://github.com/Lozii256/demon-lord/blob/codex/demon-lord-v0.12.22/AGENTS.md) · [프로젝트 현재 상태](https://github.com/Lozii256/demon-lord/blob/codex/demon-lord-v0.12.22/docs/PROJECT_STATE.md)
