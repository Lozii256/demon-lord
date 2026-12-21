# 현재 개발 기준 (AI 인수인계 첫 페이지)

갱신: 2026-12-22 (KST) · 개발 관리 규칙 초기 설정. 게임 코드 변경 없음.

| 구분 | 확인한 상태 |
|---|---|
| 소스 저장소 | Lozii256/demon-lord |
| 기본 브랜치 | main — v0.8.9 역사적 소스, 최신 개발 기준 아님 |
| 현재 개발 기준 | codex/demon-lord-v0.12.22 |
| v0.12.22 기존 소스 커밋 | `46f4d35d591a3121731c3c1293bc0153d227054b` (관리 문서 커밋 이후에도 게임 코드 동일) |
| 공개 저장소 | Lozii256/last-shelter-play/gh-pages |
| 공개 커밋 | `60be834f220c49876d2782f1cd49a3c4195de3b4` |
| 공개 빌드 경로 | `demon-lord/v0.12.22/index.html` |
| 공개 주소 | https://lozii256.github.io/last-shelter-play/demon-lord/v0.12.22/ (GitHub 경로 확인; 이번 작업에서 브라우저 접속·플레이 미검증) |
| 개발용 진입점 | king/index.html → king/ui.mjs |
| 로컬 단일 파일 | `node build.mjs` → dist/Demon-Lord-v0.12.22.html (README-v0.12.22.md) |
| 이전 문서/메타 불일치 | README.md 일부 v0.12.18 및 초기 기획, package.json version 0.12.18, docs/VALIDATION.md v0.8.9, DEV_PROGRESS.md의 과거 dev 브랜치 지시. 최신 기준으로 사용하지 말 것 |
| 검수 상태 | 이번 변경은 개발 문서/검사 도구 설정이며 새 게임 기능·게임 테스트·실제 플레이 검증을 수행한 것으로 보지 않는다. |

## 다음 작업
- 새로운 기능 요청은 아직 등록되지 않았다. [TASKS.md](TASKS.md)의 이관 항목과 신규 요청을 분리한다.
- 최신 개발 브랜치에서 분기하거나 명시적으로 지정한 작업 브랜치에서 수정한다. 새 버전 이후 위 표를 해당 버전에 맞춰 갱신한다. 원격에서 더 높은 숫자 버전이 확인되면 무조건 되돌리지 말고 현재 기준을 검증한다.
- 사용자와 기존 작업 채팅의 미완료 사항을 확인할 수 있으면 각각 ID로 이관한다. 확인할 수 없는 과거 대화를 AI가 만들어내지 않는다.

## 자료 읽는 순서
1. 루트 AGENTS.md, 이 문서, TASKS.md.
2. GAME_DESIGN.md는 누적 기획 이력, BALANCE.md는 확인된 현재 수치 요약 및 원본 코드 안내, CHANGELOG.md는 변경 기록.
3. TEST_PLAN.md, README-v0.12.22.md, DEVELOPMENT.md의 해당 버전 실행 방법, 필요 시 ROSTER_01219.md·BALANCE_012*.md/.csv·DEV_PROGRESS.md·VALIDATION.md의 과거 근거.
4. 구 버전 문서의 설정을 무심코 덮어쓰기 금지. 확정된 사용자 지시가 코드와 다르면 차이를 TASKS/CHANGELOG에 남긴다.
