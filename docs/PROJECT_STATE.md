# 현재 개발 기준 (AI 인수인계 첫 페이지)

갱신: 2026-12-22 (KST) · v0.12.24 조합·20/40R 밸런스 후보. 사용자 승인 범위만 계산 변경, 공개 배포 없음. **후보 실측 진행 중**.

| 구분 | 확인한 상태 |
|---|---|
| 소스 저장소 | Lozii256/demon-lord |
| 기본 브랜치 | main — v0.8.9 역사적 소스, 최신 개발 기준 아님 |
| 현재 작업 기준 | `codex/demon-lord-v0.12.24` — 최신 v0.12.23의 7b771ed에서 분기한 개발 후보, 공개판 아님 |
| 분기 원본 HEAD | `codex/demon-lord-v0.12.23` / `7b771ed6e9c105db6e98dbd420708335524a1ca3` |
| 실제 게임 소스 기준 | v0.12.24 후보 — REQ-47~50(사제/서브탱 및 노멀 20·40 보스). v0.12.23 기존 구현/공개판 보존 |
| 현재 HEAD 조회 | `git ls-remote --heads origin` 및 `git fetch origin refs/heads/codex/demon-lord-v0.12.24:refs/remotes/origin/codex/demon-lord-v0.12.24`. v0.12.24 탐색 f8b704d, 확정 후보 실측 대상 SHA는 후속 기록 |
| 공개 저장소 / 커밋 | Lozii256/last-shelter-play/gh-pages / `60be834f220c49876d2782f1cd49a3c4195de3b4` (2026-12-22 재조회) |
| 공개 빌드 경로 | demon-lord/v0.12.22/index.html / blob `7125a1a248acbab3cfaf32d31803733f81dccb33` |
| 공개 주소 | https://lozii256.github.io/last-shelter-play/demon-lord/v0.12.22/ (데스크톱 실제 1R 승리 및 2R 진입 관찰; 전체 플레이/모바일 미검증) |
| 개발용 진입점 | king/index.html → king/ui.mjs |
| 로컬 단일 파일 | `node build.mjs` → dist/Demon-Lord-v0.12.24.html (최종 후보 빌드 후 실측 기록) |
| 공개/로컬 비교 | 공통 importmap 64개 모듈 바이트 일치, UI 도달 63개 모두 동일. 로컬에만 감사/테스트용 모듈 39개 포함; 이를 제거한 importmap으로 정규화하면 공개 HTML과 정확히 일치. 원본 해시는 다름(빌드 구성 차이); 배포 변경 없음 |
| 이전 문서/메타 불일치 | README.md 일부 v0.12.18/초기 기획, package.json version 0.12.18, docs/VALIDATION.md v0.8.9 및 DEV_PROGRESS.md 과거 dev 지시. 최신 기준으로 사용하지 말 것(REQ-20261222-24) |
| 검수 상태 | 1ddc553 CI 기존 193/193 + 추가 16/16 PASS. 후속 로컬 추가 16/16, 정책 3/3, 실제 PC·모바일 레이아웃 및 8인/float 41/41 PASS; 역사 all 자동 탐색·기타 미완료는 TEST_PLAN 및 TASKS. 출시 완료 아님 |

## 다음 작업 (순서)
1. 최신 원격 브랜치·HEAD를 조회하고 이 문서를 갱신한다. 현재 차수는 v0.12.24 **개발 작업 브랜치**이며 이전 v0.12.22 공개본 및 v0.12.23 개발 브랜치를 그대로 유지한다. 새 게임 버전은 실제 기능 수정·검증·사용자 배포 지시 전까지 선언하지 않는다.
2. [TASKS.md](TASKS.md)의 REQ-20261222-21 및 23: 복원 가능한 과거 지시 원문을 보충하고 최신 Chromium/브라우저 환경에서 모바일 세로·가로, PC, 주사위 유물 장착/호버·재굴림, 보스 준비 HUD, 스킵/리플레이/재접속까지 검증. PC는 실제 1R만 확인했으므로 전체 원정으로 간주하지 않는다.
3. 15~20: 승인된 기존 종족·각인·유물·속성·난이도 규칙 보존. 현재 테스트에 포함된 규칙은 합격했으나 동일 정책/시드 비교 및 실제 체감의 미검증은 유지한다. 속성 수치 원문 확인 없이 변경 금지. 5종족 6인·10개 4+4 각 100판 및 쉬움/보통 목표를 검증할 때 시드·정책·결과를 BALANCE에 기록.
4. 13~14: 이전 제공 ZIP은 생성 기록과 보고가 존재하며 새로 제작한 것으로 주장하지 않는다. 실제 파일 검증을 수행하게 되면 현재 소스·에셋과 해시/내용을 비교한다.
5. 확인되지 않은 사항을 PASS로 올리지 않는다. 사용자 신규 요청을 구현 전 고유 ID로 등록한다. `node tools/check-handoff.mjs` 정상 검사, 미완료가 남은 동안 `--release` 실패는 의도된 출시 차단이다.

## 자료 읽는 순서
1. 루트 AGENTS.md, 이 문서, TASKS.md.
2. GAME_DESIGN.md는 누적 기획 이력, BALANCE.md는 확인된 현재 수치 요약 및 원본 코드 안내, CHANGELOG.md는 변경 기록.
3. TEST_PLAN.md 및 README-v0.12.22.md의 실행 방법. 필요 시 ROSTER_01219.md·BALANCE_012*.md/.csv·DEV_PROGRESS.md·VALIDATION.md 과거 근거.
4. 구 버전 규칙으로 되돌리지 않는다. 사용자 확정 지시와 코드가 다르면 차이를 TASKS/CHANGELOG에 기록한다.

## v0.12.23 작업 복원
- 요구 ID 25~37 등록; 기준 v0.12.22 86c7589, 실제 소스 후보 v0.12.23. 이전 미완료 요구 유지.
- 숨은 이름표 좌표 폴백, 16px 전열 엇갈림/피격 플래시, 양방향 후열 추격, 쉬움 초반 증원 중단, 쉬움 20·30R 충전 조정, 노멀 13~29R 한시적 보정, 공동 툴팁, 저장 슬롯 마이그레이션.
- 최종 검증: node build.mjs; npm test; node --test king/presentation.test.mjs king/choreo.test.mjs king/roster-art.test.mjs king/v01223.test.mjs; CHROME=<Chromium 실행파일> node king/v01223-playwright.mjs; node king/balance1223.mjs easy 1 50 / normal 1 50. 결과 확인 전 완료 표시 금지.
- 공개 v0.12.22 변경 없음.

### 결과
- 게임 구현/CI 기준 SHA 91085a210399044bd03bf98fb243d61c392e3a6c. 후속 문서 커밋은 결과 자료만 변경. 실제 50+50 시드/PNG·JSON/실패 및 다음 검증: [validation/v0.12.23](validation/v0.12.23/README.md).
- 쉬움 60%, 노멀 중앙 20R/클리어 2%, 현 209개 회귀 통과/과거 all 자동 탐색 실패. 이전 미완료 요구 및 역사 검사 문제 유지. 공개판 v0.12.22 그대로.

### 600판 봇 정책 추가 실측 (2026-12-22 KST)
- REQ-20261222-38 VERIFIED. 현 개발 v0.12.23의 실제 엔진(5c7ce9e, 실행 b874e9e)로 6×100판 실행. 결과 쉬움 단순/일반/숙련 66/91/51%, 노멀 2/17/26%, 노멀 도달 중앙값 20/43.5/55R. [전체 원정 CSV, 정책과 구간 보고서](validation/v0.12.23/bot-600/README.md). 숙련 고정 편성 전략은 최적/인간 플레이와 다르며 기존 REQ-20의 사람 난이도 검증·기타 미완료는 유지. 게임 소스·공개본 미변경; 다음 단계는 사용자 선택에 따른 추가 편성 통제 실험 또는 밸런스 수정(승인 시).

### 실시간 전투기록 제거 및 엄격한 0노드 기준 (진행 중)
- 기준 HEAD ba91233b3b9e788ea6b0f8f3e82bb3ccf140819a. REQ-39~41. 왼쪽 실시간 전투 표 제거, 전장 단독 확대(PC/모바일), 전투 종료 통계 보존. 최신 목표는 BALANCE 최신 절. 노드/서약 0개 원정 600판 실행 예정; 결과와 UI 실측 후 상태 갱신. 공개 v0.12.22 및 기존 게임 판정·수치 무변경.
- REQ-39/40/41 완료: [UI 실측](validation/v0.12.23/combat-layout/README.md) 및 [0노드 실측 600판](validation/v0.12.23/zero-node-600/README.md). 실행 SHA 1ddc553(게임 계산 무변경), 후속 화면 보완/기록 커밋. 전투 실시간 표 제거; PC 1600×714, 세로 390×462, 가로 814×320. 새 정책 53/91/97%, 0/13/61%, 목표와 차이는 REQ-42/43에 명확히 이관. 개발판만 수정, 공개 v0.12.22 보존.
- 최종 화면 소스 0c0b4f42ab326a10829219151dd1dc32a6e8fc97, [guard 50853641332](https://github.com/Lozii256/demon-lord/actions/runs/50853641332) 2/2 성공. 후속 검증 영수증 전용 커밋, 실제 스크린샷 artifact 17460961101. 현재 개발판 기준 REQ-42/43 및 이전 미완료 유지.

### 2,000판 조합 통제 검증 (2026-12-22 KST, 진행 중)
- 최신 원격/로컬 기준 `ec435adb7a51064484f5e8e79fe0f69f0b72adf0`. REQ-44~46. 사용자 현 전체 승률 수용 및 임의 밸런스 수정 금지. 스팀 PC 출시용, 모바일 최적화는 신규 우선순위에서 제외.
- 노멀 60R, 0노드/서약 없음, 20개 목표 편성 × seed 1~100. 6인 집중 5개(보조 2인 관측 기반), 4+4 10개, 2+2+2+2 5개. 목표 편성 추구는 합법적 주사위/교체/전직으로만 진행, 완성되지 않은 원정도 전부 집계.
- 재현: `node tools/composition-audit.mjs mix3 1 100` (각 build ID); `python tools/aggregate-composition-audit.py ARTIFACT_DIR OUTPUT_DIR`. 실제 실행 완료/원본 수신 및 검수 전 수치 보고 금지. 게임 소스·밸런스·공개 버전 변경 없음.

- 완료: [2,000판 보고서](validation/v0.12.23/composition-2000/README.md), 실행 SHA dd45e509bdab500df939ad4cdc091a031af31324, Actions 50863983662 40+1 성공, 원본 ZIP artifact 17465800527 SHA256 e8f3b3e4550e2b1b388b60d49fd1330bf4e70da041fc0f0b40ad2e405a9ce82e. 2,000판 733승, 종료 정확편성 1,952, 동일 시드 원정 20/20 전체 JSON 로컬 일치. 개발 guard 50863983496 2/2 성공. 40R 난이도 집중 및 사제/전열 조합 편차 분석. REQ-44~46 완료, REQ-16 인간/순수 종족 인과 미검증 유지; REQ-42 사용자가 현 승률 수용하여 승인 전 조정 보류. 다음은 역할·성장/각인 통제 추가 실험/PC 완주 체감(사용자 요청 시), **게임 수치 변경/배포 금지**.


### v0.12.24 밸런스 개발 후보
- REQ-47~50, 최신 원문 승인: 사제 공격/회복 하향, 해골·뱀파이어 탱커/서브탱 HP 상향, 데몬 보존, 노멀 20/40R 전투 패배율 약 40%. 149형태 및 직접 치유 독립 검수. 이전 REQ-46 동결은 당시 차수 완료 기록이며 신규 승인 범위만 변경한다.
- 3후보 × 20조합 × 20시드 = 1,200판 (Actions 50867577975, 실행 f8b704d, artifact 17467725824 ZIP SHA256 6302f926567c4e33043655dbe9a9b4c84181eeec354a17751a1b959df9c7cef5). 동일 첫 20시드 기준: 구 61.62/78.85%, mild 56.51/68.20%, medium 47.09/53.18%, strong 37.12/41.97%. strong 후보 선택(노멀 20R HP ×0.82/ATK ×0.86, 40R HP ×0.76/ATK ×0.86). 더미 원정 결과의 전체 승률 상승 가능성 있으나 다른 수치 보정 임의 금지.
- 다음: 강도 strong 개발 소스로 고정 목표 2,000 + 유연 600판 전체 검증, 기존 guard/PC UI 및 신규 4개 테스트. `node tools/composition-audit.mjs mix3 1 100`, `node tools/bot-audit-zero.mjs expert normal 1 100`; `node build.mjs`, `node --test king/v01224.test.mjs`. 시드 분모·결과 및 이전 대비를 보고, 사용자 지시 없는 배포 금지.
