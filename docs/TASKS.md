# 요구사항 추적표 (AI가 반드시 유지)

사용자의 각 지시를 구현 전에 쪼개 등록한다. 이 문서는 현재 작업의 단일 체크리스트다. 새로운 요구를 덮어쓰거나 기존 미완료를 삭제하지 않는다.

## 활성 차수
<!-- ACTIVE_TASKS_START -->
| ID | 상태 | 사용자 요구 / 완료 조건 | 변경 대상 | 검수·테스트 증거 |
|---|---|---|---|---|
| REQ-20261222-01 | VERIFIED | 최신 원격 개발 HEAD 동기화 후 프로젝트 규칙으로 이어서 작업. 원래 소스·공개본·게임 수치 보존 | Git / AGENTS.md / docs/PROJECT_STATE.md | 원격 브랜치 목록 최고 숫자 v0.12.22, HEAD cddb0fd6d09981b3930d05983fc2643dface8613. TLS CA 설정 후 clone/fetch 및 깨끗한 로컬 확인, 해당 HEAD에서 v0.12.23 개발 브랜치 생성. 기존 실제 게임 버전 0.12.22 유지 |
| REQ-20261222-02 | VERIFIED | 이전 개발 대화 지시 복원 및 미완료 항목 개별 등록. 확인 불가 원문은 지어내지 않음 | docs/TASKS.md | 과거 사용자 요청 및 AI 결과 요약 검색, 현재 코드/문서/CI 대조 후 행별 이관. 확인 범위 외 원문은 REQ-20261222-21로 BLOCKED 처리; 미확인 요구 창작 없음 |
| REQ-20261222-03 | VERIFIED | 발견된 Development guard 실패 2건 분석·해결. 이전 검증 의도를 유지하고 최신 승인 명칭·종류 수에 맞는 검증으로 정정 | king/run.test.mjs, docs/TEST_PLAN.md | 원본 Actions 50836133697 191/193. ROSTER_01219/roster.mjs 기준 stale assertion 두 건만 고쳐 branch/origin 검증 강화. Node 24.24.0: 독립 타깃 2/2, npm test 193/193, 최신 별도 10/10, 빌드 성공. 별도 검수 에이전트 PASS |
| REQ-20261222-04 | IMPLEMENTED | 중앙에서 양측 근접 병사가 겹쳐 교전, 궁수 위치 유지. 실제 화면에서 두 진영·원거리 동작 확인 | king/motion.mjs, king/presentation.test.mjs | frontline/presentation 단위 검사 PASS(920/1144); 공개 v0.12.22 쉬움 1R 3.5초 중앙 근접 교전·후열 위치 고정 관찰, 승리 및 2R 진입. 모바일/다양한 편성 미검증 |
| REQ-20261222-05 | IMPLEMENTED | 전투의 스킬명 표시 제거; 전투 수치/판정은 보존 | king/ui.mjs, king/combat-view.mjs, king/style.css | combat-view.mjs 피해·회복 숫자만 처리 및 style.css 전투 actorLabel 숨김 독립 검수. 공개 1R 0.0/3.5초 화면에서 전장 스킬·병사명 자막 미노출 확인. 다른 기술·모바일 미검증 |
| REQ-20261222-06 | IMPLEMENTED | 전투의 타격횟수 표시 제거; 피해 수치와 판정은 변경하지 않음 | king/combat-view.mjs, king/ui.mjs, king/style.css | combat-view.mjs 피해/회복 숫자와 피해 기여량만 처리; 공개 1R 3.5초 숫자 피해 유지, 타격횟수 표시 없음. 다른 기술 및 모바일 미검증 |
| REQ-20261222-07 | BLOCKED | 전투/보스 준비 좌표와 불필요한 안내 문구 제거; UI 원문 정확한 목록은 확인 필요 | king/index.html, king/ui.mjs, king/style.css | 공개 1R 준비/전투 화면 확인: 전투 중 좌표·하단 설명 미노출. 보스 준비 경고의 정확한 원문·다른 라운드·모바일 미확인 |
| REQ-20261222-08 | VERIFIED | 주사위 UI에는 현재 행동력과 소환 확률 상승분만 표시. 기본 40% 병사, 6% 유물, 14% 골드, 40% 꽝 및 꽝마다 +10%p(최대 +40%p) 유지 | king/dice.mjs, king/ui.mjs, king/presentation.test.mjs | 공개 1R 행동력 5/상승 0% → 첫 확정 꽝 후 4/+10%, 손 +5%; 2R 진입 후 7/+10% 유지. dice.test.mjs 5단계×10,000 시드 및 46,656 족보, presentation 보정 PASS. 모바일 확인 별도 23 |
| REQ-20261222-09 | BLOCKED | 도감 위치 변경: PC/모바일 조작 가능한 위치에 접근 버튼 유지. 원문상 정확한 위치 세부 지시 회수 필요 | king/index.html, king/ui.mjs | 공개 PC 헤더 도감 버튼 클릭 및 모달 확인, 모바일 준비 상태에서 버튼 생성 코드 확인. 정확한 사용자 위치 원문 및 모바일 터치 미확인 |
| REQ-20261222-10 | VERIFIED | 도감 명칭 정리, 열리는 화면에 일관된 명칭 표시 | king/index.html, king/ui.mjs | 공개 PC 헤더 도감 버튼 → 도감 모달 열기, 닫기 성공; 코드상 모바일도 동일 library 호출. 모바일 실제 조작은 별도 23 |
| REQ-20261222-11 | IMPLEMENTED | 유물마다 구별 가능한 고유 아이콘. 기존 유물 ID·효과 유지 | king/relic-art.mjs, king/presentation.test.mjs | presentation.test 고유 SVG 검증 PASS; 공개 2R 상점 희귀 마왕의 손바닥/효과 노출. 실제 획득·장착 슬롯 아이콘·터치 재검증 남음 |
| REQ-20261222-12 | IMPLEMENTED | 유물 호버 정보 표시. 터치 접근성 포함해 이름·설명 확인 | king/ui.mjs, king/hover.mjs | ui.mjs:633 owned relicSlot/aria-label, hover.mjs:32~36·54·96 이름/등급/설명과 pointerover/focus 연결 독립 코드 검수. 공개 2R 상점 설명 확인, 장착 유물 호버·터치 실동작 미확인 |
| REQ-20261222-13 | BLOCKED | 소스 ZIP 제공본이 해당 v0.12.22 소스와 일치하는지 확인 | README-v0.12.22.md / 원본 Source.zip | 이전 AI 제공 보고 및 원본 Demon-Lord-v0.12.22-Source.zip 생성 기록 확인. 제공 누락으로 단정하지 않음. 이 차수 ZIP 내부/해시 재검증 미실행 |
| REQ-20261222-14 | BLOCKED | 원본 이미지·사운드 제공본이 해당 v0.12.22 에셋과 일치하는지 확인 | README-v0.12.22.md / 원본 Assets.zip | 이전 AI 제공 보고 및 Demon-Lord-v0.12.22-Assets.zip 생성 기록 확인. 제공 누락으로 단정하지 않음. 아카이브 내용/해시·실제 청감 미검증 |
| REQ-20261222-15 | IMPLEMENTED | 기존 구버전 유물 충돌 및 과다 지급 오류 정리; 구 모드·주사위 모드의 판정/저장 호환 재검증 | king/dice.mjs, king/dice-relics.mjs, king/run.mjs, battle.mjs | npm test PASS: 50,000 첫 굴림 표본, 31종·5슬롯·중복/보스 보상, 구 유물 전투 효과 분리(dice echo), 저장 중복 방지. 모든 과거 저장 샘플 및 실제 유물 획득/호버 미검증 |
| REQ-20261222-16 | IMPLEMENTED | 종족 고유 시너지와 단일 종족 정답화 방지, 동족·혼합 전략의 선택 가치 유지 | king/lineage.mjs, battle.mjs, king/strategy-runs.mjs | npm test 종족 4/6 각 5종족, 깃발 및 지원, 데몬 보정 PASS. [2,000판 고정 목표 실험](validation/v0.12.23/composition-2000/README.md) 완료; 심한 전략별 편차 관측, 순수 유닛 효과/인간 체감 미검증. 사용자 승인 전 밸런스 조정 금지 |
| REQ-20261222-17 | IMPLEMENTED | 주사위 조작 유물 및 연계: 승인된 재굴림/고정/변환 규칙과 제한 유지 | king/dice.mjs, king/dice-relics.mjs, king/dice.test.mjs | npm test 핀+손바닥+혼돈, 핀+손가락+혼돈, 운명 중첩 차단, 재굴림/저장/환급 PASS. 실제 조작 화면 미확인 |
| REQ-20261222-18 | IMPLEMENTED | 각인 발동 연출은 실제 판정에 일치하며 과도한 전장 문구 제거와 충돌하지 않도록 확인 | king/mark-effects.mjs, king/effects.mjs, battle.mjs | npm test 각인 조합 7종 기록/스킵 일치, 32 ID, 실제 반응만 조합 라벨 PASS. 공개 1R의 독 조합/전투 화면 확인. 각인별 전체 시각·청감 검증 미완료 |
| REQ-20261222-19 | BLOCKED | 속성 가치 조정: 기존 사용자가 요청한 우선순위. 확정 변경값 원문 확인 후 동일 조건으로 비교 | king/mark-effects.mjs, battle.mjs, docs/BALANCE.md | 이전 우선순위 확인, 최종 조정값 및 완료 증거 확인 불가. 임의 밸런스 수정 금지 |
| REQ-20261222-20 | BLOCKED | 보통 60R 난이도 검증: 첫/일반/숙련 목표와 여러 조합의 성과 비교. 기존 승인 수치 유지 | king/strategy-runs.mjs, king/hand-runs.mjs, docs/BALANCE.md | 이전 목표 첫 5~15%, 일반 35~45%, 숙련 70~80% 기록; 최신 실제 플레이/동일 조건 검증 없음. 봇과 사람 결과 구분 |
| REQ-20261222-21 | BLOCKED | 전체 과거 Codex 지시의 미회수 사항 확인, 정확한 표현·수락 기준 보충 | docs/TASKS.md / 이전 Codex 개발 대화 | 개별 요구는 검색 가능한 과거 사용자 요청 요약과 AI 완료 보고에서만 복원. 전체 원문 미확보; 추가 확인 시 새 ID 이관 |
| REQ-20261222-22 | VERIFIED | 실제 공개 파일과 로컬 소스 재빌드의 일치 여부 확인, 기존 공개본 보존 | build.mjs, 공개 index.html | 공개 HEAD 60be834, blob 7125a1a, 7,369,856 bytes; 로컬 blob e43f451, 7,497,370 bytes. importmap 39개 개발·감사 모듈 추가만 차이; 공통 64개 동일, UI 도달 63개 동일, 그 39개만 제거한 로컬 HTML과 공개 HTML 바이트 일치 |
| REQ-20261222-23 | BLOCKED | PC/모바일 4개 화면 및 현 버전 브라우저 회귀, 저장/재접속/전투/유물 조작 검사 | TEST_PLAN C, 실제 공개 게임 | 공개판 데스크톱 1R·2R 및 개발판 PC 쉬움 전 구간, 격리 4뷰포트 회귀 확인. 공개판 실기기 터치·전체 원정 미검증. 로컬 의존성은 REQ-74 해결 |
| REQ-20261222-24 | TODO | 관리 인수 누락 방지: README/package version/기획 구버전 표기를 향후 승인된 버전 정책에 맞춰 정리 | README.md, package.json, docs/PROJECT_STATE.md | 현재 package 0.12.18/실게임 0.12.22 불일치 확인. 게임 버전·공개본 무변경이므로 사용자 신규 버전 승인 전 임의 변경 안 함 |
| REQ-20261222-25 | VERIFIED | 전투 피해 및 회복 숫자 화면 밖 실종 수정. actorLabel 숨김일 때 health/actor 폴백, 전투 1회 .float 생성/100% 화면 내부 실측, 숫자-only 유지 | king/combat-view.mjs, 브라우저 테스트 | CI float 41/41 (100%), numeric 41/41; 로컬 동일. validation/v0.12.23/playwright-ci.json |
| REQ-20261222-26 | VERIFIED | 근접 중앙 난전의 반 걸음 엇갈리기. Y축 약 12~18px 지그재그, 약한 X 분산; 원거리 고정, 실제 시각 확인 | king/motion.mjs, presentation.test | stageBattle Y 반대편 ±8px, 지그재그 ±3px 및 중앙 X ±15/29; presentation tests, 01-damage-heal PNG 및 독립 검수 |
| REQ-20261222-27 | VERIFIED | 피격 50~80ms 흰색 플래시 및 미세 반동. 이름/스킬/타격 횟수 텍스트 금지, 배속/리플레이/동작 줄이기 보존 | king/choreo.mjs, king/motion.mjs, CSS | choreo 1.4 tick=70ms(1×) 백색 + 기존 반동; 실제 01-damage-heal 로컬 백색 실루엣 확인 |
| REQ-20261222-28 | VERIFIED | 적 전열 생존 0이면 아군 근접이 적 후열 실제 사거리까지 이동 후 공격. 역방향 대칭, 원거리 고정; 허공 공격 금지 | battle.mjs, king/motion.mjs, frontline 테스트 | 실제 엔진 양방향 3평타 사거리 초과 0, 표시 61px; v01223.test.mjs, 02-melee-pursuit |
| REQ-20261222-29 | VERIFIED | 선택 경량 마왕의 손 VFX 픽셀/잉크 질감 통일. handSigil 파란 사각 배너 제거 반드시 보존, 파멸 화면 증거 | king/hand-view.mjs, king/style.css | crispEdges SVG, 투명 fill/background, 실제 03-hand-shatter CI 캡처; validation JSON |
| REQ-20261222-30 | VERIFIED | 쉬움 1~9R frontline 증원 완화/중단. 단순 규칙 봇 기준 50시드 쉬움 60~70%, 노멀 중앙값 18~25R; 동일 조건 비교, 필요 시 쉬움 20/30R 게이지 조정 | king/run.mjs, king/hand.mjs, king/balance1223.mjs | 모드별 seed 1~50 최종: 쉬움 30/50 60%, 노멀 1/50, 중앙 20R. BALANCE 및 final.csv |
| REQ-20261222-31 | VERIFIED | 마왕의 손 hover와 meter title이 실제 꽝/5/10/지역/쉬움 20·30R 우선 충전과 정확 일치 | king/hand.mjs, king/hover.mjs, king/hand-view.mjs, tests | 공통 handChargeRules/MISS_CHARGE/EASY_GATE_CHARGE, 단위 및 기존 dice 테스트 PASS |
| REQ-20261222-32 | VERIFIED | project(...,melee) 미사용 인자 정리. 준비/전투 좌표의 기존 의도 및 고정 원거리 유지 | king/field.mjs | project 5인자; 호출 확인, presentation/choreo 테스트 PASS |
| REQ-20261222-33 | VERIFIED | 정식 저장 키 demon-lord-dice-v2, 이전 demo/preview/legacy 체인 및 hard-backup·세이브 보존. 기존 값 삭제/덮어쓰기 금지, 재접속 테스트 | king/ui.mjs, save module/tests | save-store 체인 원본 유지, hard 충돌·쿼터 차단; legacy → formal seed27 실제 재접속 CI PASS |
| REQ-20261222-34 | VERIFIED | 보스 전술 미리보기/위험 표식/적 배치도·조언 패널 현재 상태, 의도된 삭제 여부 보고. 임의 복원/삭제 금지 | king/ui.mjs, king/style.css, GAME_DESIGN | GAME_DESIGN.md:31와 CHANGELOG, ui.mjs threat/적목록 호출 확인; 미리보기 의도적 삭제, 일반·전투 경고 보존 |
| REQ-20261222-35 | VERIFIED | 원거리 위치 고정, 전투 이름/스킬/타격횟수 제거, 숫자-only, 도감 위치, 유물 31종 아이콘, 승리 화면, handSigil 보존 | 전투 UI/effects/도감/유물/결과, 검수 | 기존 시각 UI 동결, 31종 유물 art/presentation tests, 실제 전투 캡처 및 도감 위치; 결과 DOM 동결 |
| REQ-20261222-36 | VERIFIED | 실측 스크린샷 3장 이상: 피해/회복 숫자, 전열 전멸 후 돌격, handSigil 파멸 차단; 콘솔/pageerror 0 및 숫자 생성/가시 수 비율 | Playwright 테스트, 테스트 결과 | CI 실제 PNG 3개/float 41/41/console+pageerror 0; artifact 17455527490, CI JSON |
| REQ-20261222-37 | BLOCKED | 각 쉬움30R/노멀60R 50시드 클리어율/도달 중앙값/종료 하트 분포/손 역전 수 및 판당 평균, node --test 전체/빌드 크기·v0.12.23 표기, 6개 수정 상태 보고 | king/balance1223.mjs, build.mjs, package/README, TEST_PLAN | 50+50 및 build 7,502,301 bytes v0.12.23, 209/209 guard PASS; literal all 역사 UI ENOENT FAIL(기준에서도 재현). BLOCKED: 역사 전체 정상화 필요 |
| REQ-20261222-38 | VERIFIED | v0.12.23 단순/일반/숙련 봇 × 쉬움30R/노멀60R × 동일 100시드(총 600판), 클리어율/탈락 구간 및 실제 전투 패배 분포, 봇 정책·시드 저장 | 검증 전용 정책 및 docs/validation | 기준 5c7ce9e / 실행 b874e9e. 600/600, 모드·정책별 시드 1~100; 쉬움 66/91/51%, 노멀 2/17/26%; 원본·구간·정책·로컬 30판/이전 단순 100판 일치 검증 [bot-600](validation/v0.12.23/bot-600/README.md). 게임 코드·수치·배포 무변경 |
| REQ-20261222-39 | VERIFIED | 실시간 전투기록(왼쪽 피해/회복/보호막 실시간 표) 완전 제거, PC·모바일 실제 전장 공간 확보; 피해·회복 숫자, 전투 종료 후 상세 통계 및 이전 전투 기록, 원거리 고정/추격/손 연출 보존 | king/ui.mjs, king/combat-view.mjs, king/style.css, king/field.mjs, 브라우저 검증 | PC 1144×714→1600×714, 모바일 세로 390×243→390×462, 가로 523×327→814×320; 실시간 행 0, 결과·재생·통계 비교/3뷰포트 에러 0, 8인 화면 및 float 41/41 [실측](validation/v0.12.23/combat-layout/README.md) |
| REQ-20261222-40 | VERIFIED | 새 노드 0개 기준표 고정: 단순 쉬움 60~70% (원문 6~70%는 문맥상 60~70%), 노멀 0~5%·18~25R; 일반 쉬움 80~90%, 노멀 10~20%·35~45R; 숙련 쉬움 95%, 노멀 35~50%. 노드 성장 후 노멀 일반 35~45%, 숙련 70~80% 별도 기준 | docs/BALANCE.md, GAME_DESIGN.md | BALANCE 및 GAME_DESIGN 최신 절에 목표 등록. 0노드 정의/서약 제한/노드 성장 목표 분리. 실제 목표 미충족 사항은 42, 43 |
| REQ-20261222-41 | VERIFIED | 단순: 주사위·기본 강화·첫 버튼, 상점/유물 최적화/위기 최적화 금지. 일반: 상황별 smart 권능, 상점·유물 기본 활용. 숙련: 실제 종족 시너지, 리롤 유물, 손 사용·보존 선택 최적화, 서약은 노드 해금 이후 별도. 동일 시드 각 100판/난이도, 노드 0개 끝까지 검사; 쉬움 단순 역전 ~1회/승리 하트 손실 0~1, 노멀 숙련 2~3판당 1승 리듬 및 편차 보고 | 검증 전용 봇 정책, Actions, 검증 보고서 | [600판 실측](validation/v0.12.23/zero-node-600/README.md) 실행 1ddc553, seed 1~100 각 6그룹 node=[]/pact=null. 쉬움 53/91/97%, 노멀 0/13/61%; 쉬움 단순 클리어 시 손 역전 1.23회/하트 손실 평균 0.06, 53/53 손실 0~1. 명시 hold 실측 0, 선택 규칙 단위 검증. 독립 정책 검수 및 증거 CSV |
| REQ-20261222-42 | BLOCKED | 노드 0개 목표 승률 정합 개선: 단순 쉬움 53→60~70%, 일반 쉬움 91→80~90%, 숙련 쉬움 ≥95% 보존, 노멀 숙련 61→35~50% 및 단순/일반 노멀 현 목표 보존 | BALANCE 및 판정·경제/보스 수치 후보 비교 | 사용자 2026-12-22 현 승률 수용, 추가 수치 임의 변경 금지; 재승인 전 조정 보류. 기존 목표 이력 보존 |
| REQ-20261222-43 | TODO | 노드 축적 이후 노멀 일반 35~45%, 숙련 70~80% 및 실제 서약 사용/손 보존 최적화 검증 | 노드/서약/봇 정책 별도 실험 | 노드 해금 수·마석 예산 수준을 별도로 명시하고 동일 조건/시드로 비교. 0노드 600판에 합산 금지. 명시 hold는 현재 0회 관측 |
| REQ-20261222-44 | VERIFIED | 노멀 60R, 노드 0개, 동일 seed 1~100 × 20개 목표 조합(6인 집중 5, 4+4 10, 2+2+2+2 5) 실제 게임 엔진 원정 2,000판. 목표 달성률과 실제 편성을 별도 보고 | 검증 전용 스크립트 및 원본 자료 | [2,000판 실측](validation/v0.12.23/composition-2000/README.md) 실행 dd45e50, 40×50판, 20/20 로컬 seed1 일치, 동일 시드 1~100 및 0노드 검증. 정확한 종료 목표 1,952/2,000, 733승. |
| REQ-20261222-45 | VERIFIED | 조합별 클리어율, 탈락 구간/라운드, 패배 전투 관측치와 원인 가설 분석; 인과 단정 금지 | docs/validation, BALANCE | [원인 분석/CSV](validation/v0.12.23/composition-2000/README.md): 최고 사제+데몬 96%, 최저 다크엘프+사제 0%, 40R 982/1271 전투 패배 및 258원정 탈락. 인과/역할 및 성장 혼입 명시. |
| REQ-20261222-46 | VERIFIED | 현재 전체 승률 및 게임 밸런스 유지, 임의 수정 금지. 스팀 PC 출시가 목표; 모바일 최적화 우선순위 제외 | docs/TASKS.md, PROJECT_STATE, GAME_DESIGN | 기준 ec435ad→실행 dd45e50 diff 검증 전용 workflow/script/docs만. Development guard 2/2 PASS. 공개/게임 수치 미변경, 모바일 최적화 차수 제외. |
| REQ-20261222-47 | VERIFIED | 사제 공격력 및 고유/전직/특화/6인 연계 회복량 하향; 적 사제, 공용 유물·각인 효과, 다른 종족 보존 | battle.mjs, king/balance-v01224.mjs, skills/mastery/lineage/tooltip | 사제 ATK −12%, 고유 heal −15%(ATK 기반 −25.2%), tooltip 4→3.4/12→10.2%; 신규 회귀/독립 검수 PASS. [검증](validation/v0.12.24/README.md) |
| REQ-20261222-48 | VERIFIED | 해골·뱀파이어 탱킹/서브탱 클래스만 HP 상향, 데몬 및 기타 직업·종족 능력치 보존 | king/balance-v01224.mjs, battle.mjs, UI preview | 해골 job1/4 +12%, job3 +22%; 뱀파이어 job4 +22%, job6 +15%; 149형태 대조, 데몬/기타 불변 PASS. [검증](validation/v0.12.24/README.md) |
| REQ-20261222-49 | VERIFIED | 노멀 20·40R 보스만 HP/공격 하향, 고정 조합 2,000판과 같은 조건에서 각 라운드 손 사용 후 실제 조건부 전투 패배율 약 40% (탐색 목표 35~45%). 전체 원정 승률 별도 검증·기존 수치 보존 | battle.mjs, tuning config, 동일 seed audit | 동일 2,000판 20R 688/1815=37.91%, 40R 574/1359=42.24%; 35~45% 평균 목표 PASS. 다른 보스 불변. [검증](validation/v0.12.24/README.md) |
| REQ-20261222-50 | VERIFIED | 동일 seed 조합 2,000판 및 봇 600판 재검증, 이전 판정·연출·저장·공개판 유지(승인 수치만 변경), 테스트 및 실제 PC 확인, 개발 후보 v0.12.24 | validation, guard, build, docs | 최종 2,600판, 26/26 재현, guard 2/2, 42/42 숫자 visible, 오류 0, 빌드 7,505,615 bytes. 승률 변동 및 이전 목표 편차 기록; 미배포. [검증](validation/v0.12.24/README.md) |
| REQ-20261222-51 | VERIFIED | 공격형 사제의 피해 기여도를 직전 측정의 절반 수준으로 조정. 60R 사제4·데몬4 고정 94편성에서 공격 사제의 실피해/아군 실피해 총합 약 40.6→20.3%를 목표로 검증. 치유형·기본·신화, 회복 및 약화 계수 보존 | king/balance-v01224.mjs, battle.mjs, 검증 도구 | 비신화 job 1·3·4만 분리, 10ea2e0 94개 동일 편성에서 최종 피해 점유율 40.33→20.05%, 당시 가해 피해 ×0.34. 이후 REQ-108 P13 적용 시 26.53%로 기존 목표 초과 |
| REQ-20261222-52 | VERIFIED | 공격형 데몬만 공격 소폭 하향, 탱커 스탯·생존력·방어형 및 신화 보존 | king/balance-v01224.mjs, 전투/미리보기 | 공격 전직 12형태 기본 공격력 ×0.90. 149종 비교 및 PC 호버 확인. 이전 보스·치감·간파 논의는 적용하지 않음 |
| REQ-20261222-53 | VERIFIED | v0.12.25 역할별 검증, 기존 난이도·조합과 비교, 테스트·빌드·PC 확인 및 검수, 기존 공개판과 과거 차수 미완료 보존 | docs, guard, QA | [실측](validation/v0.12.25/README.md) 9473273. 독립 검수, 193+25 PASS, 빌드 7,507,679 bytes, PC 오류 0. 2,600판 대조, 사제 6인 0승 및 쉬움 단순 19승 주의. 추가 조정·배포 없음 |
| REQ-20261222-54 | VERIFIED | 게임 기획 담당 인수: 최신 개발 브랜치와 GAME_DESIGN 및 관리 문서·실제 구현을 기획 기준으로 삼는다. 신규 기획은 시스템·콘텐츠·성장·전투·종족·직업 단위로 검토한다 | docs/PROJECT_STATE.md, docs/GAME_DESIGN.md, 관련 원본 | 최신 v0.12.25 d9cdebf 원격 조회, 관리 문서 및 roster/lineage/dice/hand/run/mastery/battle/공격 계수 코드 확인. 이번 차수는 역할 인수이며 신규 설계 및 플레이 검증은 아님 |
| REQ-20261222-55 | VERIFIED | 기획 제안 전 확정 기획과의 충돌, 장점·단점·부작용을 검토하여 승인 요청. 구체적인 제안은 별도 요구 및 승인 상태로 추적 | 기획 검토 절차 | 본 인수 기록에 절차를 명시. 신규 기획 요청 시 적용할 운영 조건이며 아직 새 기획안을 확정하지 않음 |
| REQ-20261222-56 | VERIFIED | 사용자 승인 전 실제 게임 코드·수치 변경 금지, 확정된 기획만 정식 기획 문서에 반영. 기존 미완료와 공개판 보존 | Git, GAME_DESIGN.md, BALANCE.md, 공개 저장소 | 이번 작업은 관리 인수 기록만 작성하며 코드·수치·확정 기획 및 공개판에는 변경 없음. 이후 신규 기획 승인과 구현/검증을 별개로 추적 |
| REQ-20261222-57 | IMPLEMENTED | 아트·UI/UX 담당 기준 확인: 승인된 픽셀 스타일·유닛 외형·색·화면 구조 보존, 최신 기획과 실제 구현 경로 대조 | docs/GAME_DESIGN.md, docs/ROSTER_01219.md, king/pixels.mjs, king/style.css, king/index.html | v0.12.25 d9cdebfa 기준 정적 확인. 외형 원본 시트 및 현재 실제 화면·청감 직접 검증은 미실행; 차후 디자인 검토 시 기존 스크린샷과 비교 |
| REQ-20261222-58 | VERIFIED | 캐릭터·UI·아이콘·연출·사운드 개선 방향 제안, 미승인 안은 구현하지 않음 | docs/PROJECT_STATE.md | 5분야 제안 및 승인 절차를 역할 인수 항목에 등록. 제안은 디자인 확정/구현/실제 체감 검증이 아님 |
| REQ-20261222-59 | VERIFIED | 기존 에셋 임의 교체 금지 및 신규 디자인 사용자 승인 전 반영 금지 | docs/PROJECT_STATE.md, king/art | 역할 규칙 명시; 이번 차수 관리 문서만 갱신, 그래픽/사운드 원본 미변경 |
| REQ-20261222-60 | VERIFIED | PC 환경 및 가독성 우선; 현재 모바일 지원 제거 금지. 승인된 디자인 수정 시 PC 1600×900/1280×720 및 1920×1080 화면에서 배치·잘림·글자·마우스/키보드 조작 확인 | docs/PROJECT_STATE.md, docs/TEST_PLAN.md | 검수 기준 등록(1920×1080은 권장 추가 기준). 이번 차수 화면 변경과 신규 실측 없음 |
| REQ-20261222-61 | VERIFIED | 아트·UI/UX 작업이 전투 판정·밸런스·저장·기존 기능 및 공개판을 변경하지 않도록 하고 승인된 연출만 반영 | docs/PROJECT_STATE.md | 관리 문서만 갱신하며 판정/수치·저장 및 배포 변경 없음. 후속 작업은 동일 시드 및 리플레이/스킵 검증 |
| REQ-20261222-62 | VERIFIED | 밸런스 담당 역할 기준 등록: 매 분석 전 최신 개발 브랜치의 BALANCE 및 실제 엔진 호출 경로를 확인 | docs/BALANCE.md, 원본 엔진 | 역할 기준 등록. v0.12.25 HEAD d9cdebf, balance-v01224.mjs와 battle.mjs 연결 및 기존 실측 보고서 확인. 신규 실험 없음 |
| REQ-20261222-63 | VERIFIED | 비교 실험은 동일 시드·동일 조건으로 설계하고 달라진 조건은 명시하는 운영 기준 등록 | docs/BALANCE.md, TEST_PLAN | 시드·정책·노드·서약·편성·성장·권능 조건 및 고정 전투/새 원정 구분 등록. 추후 실험은 별도 요구로 추적 |
| REQ-20261222-64 | VERIFIED | 난이도·편성·직업·전투 기여도를 분리하여 분석하는 운영 기준 등록 | docs/BALANCE.md | 4개 분석 축과 직업 성급별 비교, 손 피해 및 피해 외 기여 분리 기준 등록. 실제 새 분석은 별도 실행 |
| REQ-20261222-65 | VERIFIED | 시행 횟수와 원본 결과 기록, 인간 플레이와 봇 결과 구분하는 운영 기준 등록 | docs/BALANCE.md, TEST_PLAN | 원본 경로·실행 명령·시드별 결과·분모 및 사람/자동화 구분 등록. 금차 인간 0판/봇 0판 |
| REQ-20261222-66 | VERIFIED | 사용자 승인 없이는 밸런스 수치·게임 코드·공개판을 변경하지 않는 운영 기준 등록 및 이번 차수 동결 | 관리 문서만 | 운영 기준 문서화. 변경 범위 docs 관리 문서만; 기존 수치 및 게임 코드 수정·배포 없음 |
| REQ-20261222-67 | VERIFIED | 프로그래머 역할 착수: 최신 개발 브랜치·AGENTS·PROJECT_STATE·TASKS 및 관리 문서 확인 | Git, AGENTS.md, docs/PROJECT_STATE.md, docs/TASKS.md | v0.12.25 d9cdebf 로컬 clone/fetch clean 및 공개 v0.12.22 HEAD/blob 재확인. 동시 기획 인수 기록 270261a 확인하고 기존 기획·아트·밸런스 54~66 보존. 신규 게임 구현 요청 없음 |
| REQ-20261222-68 | VERIFIED | 사용자 요구 개별 등록, 승인 범위 최소 구현, 기존 기능과 저장 데이터·그래픽·밸런스 보존 | 프로그래머 운영 절차 / TASKS.md | 해당 운영 조건을 이 문서에 등록. 신규 구현 작업은 별도 요구 ID 및 수락 기준으로 추적하며 이번에는 코드 변경 없음 |
| REQ-20261222-69 | VERIFIED | 개발·검수·자동 테스트·실제 동작 검증 분리, 결과/미완료 GitHub 기록, 승인 없는 공개판 변경 금지 | 프로그래머 운영 절차 / TEST_PLAN.md / CHANGELOG.md | 착수 형식 검사를 실행하고 기존 21개 미완료 출시 차단 확인. 신규 게임 테스트 미실행. 이후 구현은 별도 검증, 공개 배포 없음 |
| REQ-20261222-70 | VERIFIED | 총괄 개발 관리: 최신 개발 브랜치와 AGENTS 및 관리 문서 확인, 공개 배포와 분리 | AGENTS.md, docs, 원격 refs | v0.12.25 HEAD 87e71a7b830c9291a751d26c3620813cb5765049; 실측 게임 소스 9473273. 최신 브랜치 full clone/fetch·관리 문서와 원자료 확인; 공개 gh-pages 60be834 및 공개 v0.12.22 blob 7125a1a 재조회 |
| REQ-20261222-71 | VERIFIED | 완료·진행·미완료 구분 및 우선순위 관리, 기존 요구와 승인 범위 보존 | docs/TASKS.md, PROJECT_STATE.md | 기존 69행 집계 VERIFIED 47, IMPLEMENTED 10, BLOCKED 10, TODO 2, IN_PROGRESS 0; 총괄 점검 절과 우선순위 권고안 등록, 기존 행 불변 |
| REQ-20261222-72 | VERIFIED | 역할별 작업 결과의 GitHub 기록 대조 및 조율 절차 설정 | docs/PROJECT_STATE.md, TEST_PLAN.md | 역할별 기획 270261a, 아트/UI 15b79e7, 밸런스 3f8f80e, 프로그래머 87e71a7 기록 확인 및 보존. 후속 역할/검수/개발은 최신 HEAD와 요구 ID를 공유; 다른 채팅 원문 및 미커밋 작업은 직접 확인하지 않음 |
| REQ-20261222-73 | VERIFIED | v0.12.25 GitHub 전체 추적 자료와 주요 원본 실측 자료 확보, 현재 개발 작업 재개 가능 상태 확인 | Git 작업 사본, docs/validation, Actions 자료, build.mjs | 297개 추적 파일 및 브랜치 전체 조상 이력 clone, git fsck PASS; 최신 검증 ZIP 17471247009/17472036508 다운로드 및 기록 SHA256·ZIP 무결성 일치. node build.mjs 7,507,679 bytes, 기존 v0.12.25 SHA256 정확 일치; 게임 소스/수치/에셋/버전/공개판 불변 |
| REQ-20261222-74 | VERIFIED | 현 작업 환경에서 브라우저 실동작 검증에 필요한 의존성 준비 확인 | package-lock.json, Playwright/Chromium, TEST_PLAN | 저장소 외부 격리 환경에서 Playwright Core 1.66.1·Chromium 158.0.8127.0으로 빌드 실동작과 회귀 3개 실행. 기존 오프라인 캐시 실패 및 시스템 Chromium 부재 이력은 유지. [결과](validation/v0.12.25/pc30/regression.json) |
| REQ-20261222-75 | VERIFIED | 멀티 에이전트 운영 규칙 등록: 착수 시 최신 GitHub 개발 브랜치와 필수 관리 문서 확인 | AGENTS.md §5, PROJECT_STATE | 기준 4da5f46 원격 fetch 및 버전 확인; 새 차수별 최신 기준 확인 절차 문서화 |
| REQ-20261222-76 | VERIFIED | 멀티 에이전트 운영 규칙 등록: 사용자 지시를 독립 요구사항과 수락 기준으로 구분해 TASKS에 먼저 등록 | AGENTS.md §1/5, TASKS | 운영 요구 75~86을 개별 행 등록; 향후 기능 작업은 별도 REQ로 추적 |
| REQ-20261222-77 | VERIFIED | 멀티 에이전트 운영 규칙 등록: 필요한 하위 에이전트 생성 및 기획/개발/밸런스/디자인/QA/테스트 위임 | AGENTS.md §5, PROJECT_STATE | 역할과 위임 정보 및 실제 생성 여부 기록 규칙 등록; 개별 개발 작업의 생성은 작업 범위에 따라 결정 |
| REQ-20261222-78 | VERIFIED | 멀티 에이전트 운영 규칙 등록: 독립 작업 병렬화, 동일 파일 동시 편집 및 충돌 수정 금지 | AGENTS.md §5 | 파일 소유권, 허용 범위, 작업 의존성, 순차/분리 작업 사본 및 총괄 통합 규칙 등록 |
| REQ-20261222-79 | VERIFIED | 멀티 에이전트 운영 규칙 등록: 개발과 독립 검수 담당자 분리, 테스트 실행 구분 | AGENTS.md §3/5, TEST_PLAN | QA 읽기 전용, 기준 SHA/diff/수락·보존 조건 대조, 테스트 증거 요구 등록 |
| REQ-20261222-80 | VERIFIED | 멀티 에이전트 운영 규칙 등록: 총괄 담당자가 결과를 직접 취합하고 모든 요구사항 충족 여부 검토 | AGENTS.md §5 | 요구별 구현·부작용·독립 검수·실제 실행 증거 대조 절차 등록 |
| REQ-20261222-81 | VERIFIED | 멀티 에이전트 운영 규칙 등록: 실패 및 누락 항목 재지시 후 수정 결과 검수와 재검증 | AGENTS.md §5, TEST_PLAN | 원인·재작업 범위·회귀 재실행 및 수정 후 재검수 규칙 등록 |
| REQ-20261222-82 | VERIFIED | 멀티 에이전트 운영 규칙 등록: 실제 실행 증거 없는 작업 완료 처리 금지 | AGENTS.md §4/5, TASKS, TEST_PLAN | 실행 실패/미검증은 BLOCKED 또는 IMPLEMENTED 유지; 관리 규칙 등록과 게임 검증 구분 |
| REQ-20261222-83 | VERIFIED | 멀티 에이전트 운영 규칙 등록: GitHub 관리 문서와 테스트 결과 갱신 | AGENTS.md §5, PROJECT_STATE, TASKS, CHANGELOG, TEST_PLAN | 차수별 상태/증거/실패/미완료 및 기준·결과 SHA 갱신 규칙 등록 |
| REQ-20261222-84 | VERIFIED | 멀티 에이전트 운영 규칙 등록: 요구사항별 결과·미완료·수정 파일·검증 증거·브랜치/커밋 최종 보고 | AGENTS.md §4/5 | 에이전트 분담과 검수, 배포 여부를 포함한 한국어 보고 규칙 등록 |
| REQ-20261222-85 | VERIFIED | 멀티 에이전트 운영 규칙 등록: 하위 에이전트 불가능 시 역할별 순차 실행 및 사실 보고 | AGENTS.md §3/5 | 사용 불가 시 원인·수행 범위 및 독립 검수 제한을 기록하는 대체 절차 등록 |
| REQ-20261222-86 | VERIFIED | 멀티 에이전트 운영 규칙 등록: 승인 전 기존 확정 기획 변경 및 공개 버전 배포 금지 | AGENTS.md §2/4/5 | 총괄 역할 변경을 새 기능/기획 승인으로 해석하지 않음; 게임 소스·기획·수치·공개판 보존 |
| REQ-20261222-87 | VERIFIED | 1순위 사제 전직 분석. 1~3성 공격 및 치유 역할을 동일 조건에서 측정하고 피해 역전과 해석 한계를 제시 | 전직 전후 단일 표적 비교 | [현행 440건](validation/v0.12.25/priority-1/priest/duels.csv) 44쌍 모두 첫 공격·누적 감소. 무피격 단일 표적 한계 기록 |
| REQ-20261222-88 | VERIFIED | 1순위 쉬움 난이도 분석. 동일 시드로 사제와 데몬의 영향 및 탈락 구간을 분리하고 비교 | 쉬움 0노드 11조건 × 120시드 | [동일 시드 원정](validation/v0.12.25/priority-1/README.md) 현행 19/100, 2성 조정만 해제 45/100, 치유 부재 시 확보 74/100. 실제 사람 검증 대기 |
| REQ-20261222-89 | VERIFIED | 1순위 결과 취합과 개선 후보·부작용 및 검증 순서 제시. 재조정은 승인 대기 | 분석 결과 및 우선순위 정리 | [개선 순서와 다음 검증](validation/v0.12.25/priority-1/README.md) 전직 안내·피해 분리·20R 만회 수단 검토. 적용 승인 없음 |
| REQ-20261222-90 | IN_PROGRESS | 2순위 PC 실제 플레이 및 기능 안정성 확인 | TEST_PLAN C, REQ-23 및 74 연계 | [쉬움 PC UI 30R](validation/v0.12.25/pc30/README.md) 1회 완주 및 기능 검증. REQ-116~119 수정 검증. 사람 PC 평가·보통 UI 완주·시드 1·3 후속 미검증 |
| REQ-20261222-91 | TODO | 3순위 캐릭터·UI·전투 연출 완성도 개선 준비 | 아트·UI, REQ-57 연계 | 기존 승인본과 비교 후 개선안 제시, 미승인 변경 금지 |
| REQ-20261222-92 | TODO | 4순위 성장 콘텐츠와 조합 다양성 검증 | REQ-16, 20, 43 연계 | 성장 조건을 분리해 조합별 성과와 선택 가치 점검 예정 |
| REQ-20261222-93 | TODO | 5순위 Steam PC 정식 출시 준비 | 출시 계획 및 점검 | 출시 요건과 미완료 및 승인 필요 범위 확인 예정. 등록·결제·배포 승인 없음 |
| REQ-20261222-94 | VERIFIED | 사용자 추가 요청. 분석과 함께 구체적 보완점·개선안, 예상 효과·위험 및 채택 기준 제시 | 후보 비교와 채택 조건 제시 | [실험 및 개선안](validation/v0.12.25/priority-1/README.md) 평타 0.56·기타 0.20 후보 전직 역전 0쌍, 보통 94전 20.67%, 쉬움 20/100. 검토만 완료 |
| REQ-20261222-95 | VERIFIED | 개선안 C 추가 검증. 기존 0.34와 평타 0.56·기타 0.20을 새 동일 시드, 다수전·전직·보통 조합에서 비교 | 분석 전용 실험 | [전투 1,280건 및 원정 500판](validation/v0.12.25/priest-review/README.md) 비교. 역병형 5표적 총피해 −31.02% |
| REQ-20261222-96 | BLOCKED | C에 문제가 없을 때만 적용. 문제 발견 시 현행 보존과 근거 기록 | 아군 주사위 비신화 공격 사제 1·3·4 한정 | 적용 보류. 17R 역병형 13→8승/32, 맹독 첫 전직 누적 피해 감소 4건 재현. 당시 ×0.34 유지. 이후 별도 승인한 P13은 REQ-108 |
| REQ-20261222-97 | VERIFIED | 사제 전직 안내 개선. 현재 치유 사제 유무 및 공격·치유 역할을 명확히 표시하고 선택권 유지 | 전직 비교 UI | [실행 결과](validation/v0.12.25/priest-review/promotion.json) 전직 브라우저 11건, 키보드·클릭·터치·저장 복귀 및 한글 검사 통과 |
| REQ-20261222-98 | VERIFIED | 보스 유지. 기존 전투·저장·기타 직업/게임·공개판 보호 | 전투·보상 및 범위 검수 | [개발 검증](https://github.com/Lozii256/demon-lord/actions/runs/50889424036) 회귀 193+25건, 브라우저 통과. 엔진·보스·저장·공개판 변경 없음 |
| REQ-20261222-99 | VERIFIED | 쉬움 20R 패배 보상 단독 시험. 3성 미만 경험치 15→30, 다른 보상과 실제 게임 유지 | 실험 전용 비교 | [쉬움 120쌍](validation/v0.12.25/priest-review/reward/NOTES.md)과 정산 경계 144쌍 확인. 19→22/100 및 6→4/20, 현행 15 유지 |
| REQ-20261222-100 | VERIFIED | 밸런스 조정 가능성 및 한계 설명. 단독 전투와 실제 조합 차이를 구분해 후속 검증 방향 제시 | 1순위 보고서 | [정책·전직·각인·다수전별 결론](validation/v0.12.25/priest-review/README.md)과 개선 방향 제시. 후속 배율 후보 미검증 |
| REQ-20261222-101 | VERIFIED | 자동 밸런스 탐색 시스템 구축. 수치 조합 생성·실제 엔진 실행·목표별 거리·순위와 재현 방법 제공 | 독립 분석 도구 | [사용법](../tools/balance-search/README.md) 및 자동 실행·선별·재현 검증. 모델 4건과 점수 검증 3건 통과 |
| REQ-20261222-102 | VERIFIED | 동일 조건으로 현행과 후보를 시뮬레이션하고 기존 밸런스 목표에 가장 가까운 조합 선별 | 사제 승급·다수전·고정 편성 및 난이도별 원정 | [자동 탐색 및 검증](validation/v0.12.25/auto-search/README.md) 16개 후보 중 최초 조건 통과 12개, p09 1위. 3,600판과 전직 11,520건 및 60R 재전 1,692건 |
| REQ-20261222-103 | VERIFIED | 선별 후 별도 시드로 재검증하고 미달 지표·부작용과 원자료 기록 | 독립 검수·자동 회귀·검증 원정 | [자동 탐색 및 검증](validation/v0.12.25/auto-search/README.md) 독립 원정 5,200판씩 2회와 후속 전투 검산. p09 17R 실패, p13 두 묶음 통과. 목표 미달로 적용 보류 |
| REQ-20261222-104 | VERIFIED | P13 기준 공격 사제 2성·3성 배율 분리 및 2차 자동 탐색. 원정·전직·기여도를 같은 조건에서 비교 | 실험 도구와 실행 기록 | [P13 2차 탐색과 30R 원인 분석](validation/v0.12.25/split-search/README.md) 20개 조합 중 s14·s13 통과. 최초 전직 검사 오류 수정 후 4,400원정 및 3묶음 재실행 |
| REQ-20261222-105 | VERIFIED | 2차 선별 후보를 새 시드에서 전직·고정 전투·난이도별로 검증 | 독립 검산과 시뮬레이션 | [P13 2차 탐색과 30R 원인 분석](validation/v0.12.25/split-search/README.md) 10,400원정과 새 전투 5,120건 대조. s14 통과, s13 통과. 목표 미달로 미적용 |
| REQ-20261222-106 | VERIFIED | 쉬움 30R 패배 원인 분석. 20R 전후 성장, 최종 전투 및 손 개입을 분리하여 관찰 | 쉬움 단순 봇 실전 기록 | [P13 2차 탐색과 30R 원인 분석](validation/v0.12.25/split-search/README.md) 400회 원정 대조, 현행 도달 98·패배 73건. 진형·손 대조와 85쌍 2페이즈 확인 |
| REQ-20261222-107 | VERIFIED | 보스 유지. 실제 게임·기타 직업·패배 보상·저장·공개판 보존 | 비교 검수 및 회귀 | [P13 2차 탐색과 30R 원인 분석](validation/v0.12.25/split-search/README.md) 보스 5개 능력치, 경험치 15, 게임 빌드 동일 및 회귀·브라우저 통과. 미배포 |
| REQ-20261222-108 | VERIFIED | 개발판에 P13만 적용. 아군 주사위 비신화 공격 사제 2·3성 직업 1·3·4에 기존 실험 배율 일치 | 전투 계산·배율 원본 | [P13 적용 검증](validation/v0.12.25/p13/README.md) 12개 형태의 공통 배율. 전직 3,200전과 60R 94전 실험 일치. 피해 점유율 목표 초과 기록 |
| REQ-20261222-109 | VERIFIED | 적용 수치에 맞춰 기존 전직·유닛·기술 안내의 수치 정합성 유지 | UI·안내 | [P13 적용 검증](validation/v0.12.25/p13/README.md) 브라우저 전직·저장 복귀 12건, 공격 세 경로의 1R 재생과 엔진 통계 일치 |
| REQ-20261222-110 | VERIFIED | 실제 엔진과 P13 실험의 동일 시드 일치, 자동 회귀 및 보스·보상·저장·공개판 보존 확인 | 자동 테스트·검산·검증 문서 | [P13 적용 검증](validation/v0.12.25/p13/README.md) c13fc62 개발판 5,200원정, 기본 193 및 추가 26건 통과. 보스·보상·저장·공개판 유지. 44021 반례 기록 |
| REQ-20261222-111 | VERIFIED | 개발판 쉬움 신규 원정을 PC 화면에서 실제 조작해 30R까지 진행하고 경로·승패 기록 | 실제 게임 UI | [063ceb1 실행](validation/v0.12.25/pc30/README.md) 신규 시드 4178002180, AI가 격리 PC UI 조작. 일반 재생 9전·18R 복귀 1전·스킵 20전. 30승·목숨 3·마석 21, 실기기 사람 평가 별도 |
| REQ-20261222-112 | VERIFIED | 사제 전직 전후 안내·역할·기여도와 체감 평가 | 사제 전직·전투 기록 | 6·16R 이단심문관→처형관, 8·21R 템플러→세이지. [선택 사본 4전](validation/v0.12.25/pc30/pairs.json)과 본 원정 분리. 세이지 30R 실제 회복 1,990. 3성 구분 제안 REQ-119 |
| REQ-20261222-113 | VERIFIED | 쉬움 난이도와 20·30R 손·생존 및 패배 원인 검토 | 원정 진행·전투 결과 | 20R 원래 배치 파멸 6인 승리, 아끼기 전멸. [배치 24×4](validation/v0.12.25/pc30/check20.json). [30R 네 선택](validation/v0.12.25/pc30/contact30.json) 전부 생존 8인. 이번 원정의 한계와 44021 패배 구분 |
| REQ-20261222-114 | VERIFIED | PC 조작 및 기능 안정성 확인. 저장 복귀·보상·스킵·재생·오류 점검 | 게임 화면·원정 저장 | [30/30전 독립 검산](validation/v0.12.25/pc30/final.json), 저장본 12쌍 동일, 새로고침 6회, 콘솔·페이지 오류 0. 입력 도구 대기 3회 복구. 검증 수행 완료, 발견 이슈 REQ-116~118 미수정 |
| REQ-20261222-115 | VERIFIED | 수치·보스·기존 데이터·공개판 유지, 개선점과 우선순위 제시 | 독립 검수·관리 문서 | [개선 제안 및 재현](validation/v0.12.25/pc30/README.md). 관리 문서·근거만 변경. 개발 HTML SHA256 d6e04cab…dcee·공개 60be834·보스·전투 수치·20R 보상·기존 사용자 저장 보존 |
| REQ-20261222-116 | VERIFIED | 20·30R 보스전의 근접 접근 정체 수정. 전선·사거리·행동 불가 상태 보호 | battle.mjs, king/frontline.test.mjs | [고정 100조건](validation/v0.12.25/pc-fixes/contact-replay.json) 전열 평타 0회가 있는 조건 88→0. 다른 28전 프레임·이벤트·통계 동일. 신규 보스 대조 5건 기존 실패→통과 |
| REQ-20261222-117 | VERIFIED | 마왕의 손과 병사 피해를 분리해 순위·MVP·상세·활약상·이전 전투에 표시. 구 저장 보존 | king/field.mjs, highlights.mjs, ui.mjs, battle.mjs | [실제 화면](validation/v0.12.25/pc-fixes/browser.json) 20R 병사 9,001 + 손 6,001, 30R 병사 12,499 + 손 1,389. 분리 불가 시 안내. 무피해 손은 명시적 0 |
| REQ-20261222-118 | VERIFIED | 권능 선택 복귀 안내와 정산 결과를 구분하고 선택·보상 경로 유지 | king/hand-view.mjs, ui.mjs, style.css, hand-ui.test.mjs | 권능 선택 복귀 10·20·30R, 중단 정산 18R 실제 검증. 아끼기·시전 차단·귀환·광폭·수호 회귀 통과 |
| REQ-20261222-119 | VERIFIED | 2성 치유 가능 사제와 치유 전직 수 구분. 3성 직업명 버튼과 효과·조건 표시 | king/ui.mjs, style.css | 사제 경로 13건 전직·저장 복귀. 1280×720 전설 3각인 및 844×390 가로 포함. 2·3성 P13 수치 불변 |
| REQ-20261222-120 | VERIFIED | 기존 자동 탐색 시스템으로 동일 시드와 별도 시드에서 수정 전후 난이도·사제 기여도·회귀 검증 | tools/balance-search, 검증 자료 | [비교 보고](validation/v0.12.25/pc-fixes/README.md) 버전별 400원정·1,280전·고정 94편성. 쉬움 단순 63→157/200. [추가 2,600쌍](validation/v0.12.25/pc-fixes/paired-1-100.csv)에서 쉬움 단순 31→74/100. 목표 초과 기록, 추가 수치 적용 없음 |
<!-- ACTIVE_TASKS_END -->

복원 항목은 새 기능 지시가 아니다. IMPLEMENTED는 기존 코드/보고에서 구현 정황이 있는 **재검증 대기** 항목이며 미구현으로 단정하지 않는다. BLOCKED는 상세 원문 또는 현재 버전의 검증 증거가 부족하다. 12-21 UTC의 과거 기록 요약을 근거로 이관하며 확인되지 않은 세부 요구는 추가하지 않는다.

## 상태 규칙
- TODO: 요구 등록, 미착수.
- IN_PROGRESS: 작업 중.
- IMPLEMENTED: 변경은 확인했으나 검수 또는 테스트 미완료.
- VERIFIED: 수락 조건에 대한 실제 검수와 테스트 근거가 모두 존재. 테스트 명령/결과 또는 직접 재현·검수 기록과 파일·경로를 기재.
- BLOCKED: 실패·권한 부족·기획 충돌·미검증. 원인과 다음 단계 기록.
- CANCELLED: 사용자가 명시적으로 취소. 증거 칸에 취소 지시 날짜·근거 기록.
- 확인 안 한 것을 VERIFIED로 올리지 않는다. 핵심 미완료가 있으면 전체 완료를 선언하지 않는다.
- 차수 완료 시 해당 표 행을 아래 완료 이력으로 이전하고 기준/결과 커밋·실행 증거를 남긴다. 취소 이력도 보존한다. 이 문서는 공개 저장소이므로 개인정보/비밀/채팅 원문 전체를 기록하지 않는다.

## 인수인계 및 확인 필요 (기능 개발 요청 아님)
- [x] 확인 가능한 기존 사용자 지시와 AI 보고 요약을 찾아 위 요구 ID별로 이관했다. 전체 기존 Codex 원문 미회수는 21 참조.
- [x] 원격 최신 숫자 v0.12.22, HEAD cddb0fd 확인 후 v0.12.23 개발 작업 브랜치에서 이관 진행.
- [ ] 현 버전의 README/패키지 버전/일부 누적 기획이 서로 다름. 승인된 버전 정책에 맞춰 정리할 경우 별도 요구로 등록. 게임 수치 변경과 혼동하지 않는다.
- [x] 기존 npm test와 별도로 presentation/choreo/roster-art 10개 실행 및 Development guard 검사 목록 확인.
- [ ] 공개 1R 플레이와 2R 진입은 확인했지만 전체 원정/모바일/저장 호환 실조작은 23에서 이어서 검증한다.

## 완료 이력
- 2026-12-22: 개발 관리 규칙 초기 설정 요청. 게임 기능 변경 없음. 설정 자체는 문서/스크립트 커밋과 재조회로 검증.
- 2026-12-22: 최신 소스 cddb0fd에서 이관·CI 검수. REQ-20261222-01/02/03/08/10/22 검증 근거는 위 활성 표 및 TEST_PLAN의 차수 영수증 참조. 차수에 미완료가 있어 완료 이력으로 행을 이전하지 않는다.

- 2026-12-22: v0.12.23 요구 25~37 실제 수정/검증 기록. 37의 역사 검사 실패를 삭제하거나 합격 처리하지 않음. 현 회귀·브라우저 PASS; 공개 배포 없음.

- 2026-12-22: REQ-62~66은 밸런스·데이터 분석 담당 운영 기준 등록 완료 기록이며, 개별 향후 실험이 완료되었다는 의미가 아니다. 이전 미완료 행을 유지한다.

## 프로그래머 역할 운영 규칙 (2026-12-22 KST; 구현 요청 아님)
- 착수마다 최신 원격 개발 HEAD와 AGENTS, PROJECT_STATE, TASKS 및 관련 관리 문서 확인.
- 사용자 구현 요청을 개별 REQ ID·수락 기준·보존 조건으로 등록한 후 승인 범위만 구현. 기존 기능·저장 데이터·기획·그래픽·밸런스 보존.
- 개발, 독립/별도 검수, 자동 테스트, 실제 PC 동작 검증을 분리하고 미검증은 완료 처리하지 않음.
- 변경·검증·미완료를 GitHub 관리 문서에 남기며 승인 없는 공개판 수정·배포 금지. 신규 기능 지시가 없으므로 REQ-67~69는 착수 및 운영 규칙 설정만을 의미한다.
