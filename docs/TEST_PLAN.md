# 완료 전 검증 계획

[검증 결과](validation/v0.12.27/README.md) · 게임 aa0eb36. PC Chromium 자동 30·60R 완주, 단위·회귀 258개, 2,000판, 1740쌍, Windows 신규·업데이트 통과. 사람 체감·청취 및 실험안 실적용 제외.

## 2026-12-22 KST · v0.12.27 · 기준 2708507 · REQ-251~261

단위 테스트 232개와 추가 회귀 26개 통과. tools/qa27에서 보호막 비교와 권능 UI, 신규 백업 및 주사위 4연속 꽝을 점검한다. 도구별 결과는 REQ-251~261에서 추적한다.

## 2026-12-22 KST · v0.12.26 안정화 · 기준 cf85c4f

npm test 220건 통과. 독립 QA 및 Chromium 자동 플레이 30·60R 완주, 저장 복원, 표시 및 실패 처리 확인. 사람 플레이는 미검증. [REQ-245~250 근거](validation/v0.12.26/stable/README.md)

## 2026-12-22 KST · v0.12.26 PC·600판 QA · 기준 a0c02ba

[실측 및 재현](validation/v0.12.26/pc600/README.md) · REQ-243~244. 무노드 각 100판 단순·일반·숙련 순 쉬움 74/100/100%, 보통 0/59/89%. PC 양 난이도 자동 완주 및 권능 372쌍 별도 비교. REQ-245~247 수정 대기. 게임 변경·배포 없음, R12 보류.

## 2026-12-22 KST · v0.12.26 · REQ-241~242 · 기준 dc4b9b3

npm test 219/219, node build.mjs, python3 tools/windows/test_build.py 통과. tools/windows/offline.cjs에서 R11 → .26 동일 경로 보통 1R 저장 유지. Chromium 156 브라우저 자동 조작에서 3배속 스킵 클릭이 이미 열린 모달과 경합해 시간 초과. 1배속으로 재검증해 분노의 불꽃 장착, 5·6R 권능 선택창 복원 및 사용 후 정산, 오류 0 확인. 독립 QA는 R11 HTML과 버전 외 내용 일치, ZIP 해시와 실행기 확인. Windows 실제 실행은 원격 QA 별도. ZIP SHA256 fb6a12e5eab2b649d22cac8c9237f08b7d56eec692e40a6459bae68eb6b3560d.

## 2026-12-22 KST · v0.12.25 R11 권능 연구 · REQ-238~240

npm test 219/219, 권능·성장·표현 회귀 묶음 50/50(일부 중복). Chromium 권능 조작과 PC 스킵·복원 검증. 후반 밸런스와 인간 플레이는 별도. [검증 기록](validation/v0.12.25/studies/README.md) · 기준 30fce96


## A. 착수 기준 및 추적
- [ ] git status, 현재 브랜치·HEAD, 원격 브랜치·최신 배포 상태 확인.
- [ ] 사용자 요구 전부를 TASKS의 고유 ID로 등록, 수정 전/후 및 보존 조건 명시.
- [ ] 변경 전 기준 빌드와 재현 결과 기록. 기존 실패를 새 변경으로 인한 실패와 구분.

## B. 코드/빌드
- [ ] Node.js 24 권장. 현재 버전은 README-v0.12.22.md 기준 `node build.mjs`로 단일 HTML 생성 (현재 이름 dist/Demon-Lord-v0.12.22.html); 다음 버전에서 파일명/타이틀/실제 UI 버전 일치 확인.
- [ ] `npm ci`, `npm test`로 기존 엔진 회귀 검사(의존성 및 실행 조건 확인).
- [ ] 최신 단위 테스트를 명시적으로 추가 실행: `node --test king/presentation.test.mjs king/choreo.test.mjs king/roster-art.test.mjs`. package.json의 기존 test 목록에 자동 포함되지 않는다는 점 주의.
- [ ] 변경한 모듈의 테스트, 실패 재현, 경계값, 수락 조건 추가. npm test와 신규 테스트 목록의 누락 여부를 확인.
- [ ] `npm run test:browser`, `npm run test:preview`, `npm run test:lab`은 각자의 구버전 화면/키/브라우저 의존성 확인 후 관련 시나리오를 실행. 이전 UI 의도와 현재 디자인의 차이는 문서화하고 최신 실제 조작 테스트로 대체.
- [ ] 코드 diff에서 요청 범위 외 코드·에셋·저장 키·ID 변경이 없는지 검수.

## C. 실제 조작 테스트 (PC + 모바일)
- [ ] PC 1600×900 / 1280×720, 모바일 세로/가로 터치(예: 390×844·844×390)에서 전장, 주사위, HUD·툴팁, 결과창의 겹침·잘림·탭 대상 확인.
- [ ] 신규 시작, 이어하기, 리로드, 주사위 확정/꽝/골드/유물/영입/강화/교체/전직/각인, 취소/연속 클릭, 행동력·골드 중복 지급/소모 확인.
- [ ] 올바른 유닛 외형/이름/발 좌표, 배치 이동→시작→실제 재생→리플레이, 근접 중앙 전투 및 원거리의 이동 규칙, 동작 줄이기, 1·2·3배속, 스킵/재생 승패 일치.
- [ ] 전투 중 HUD가 전장을 가리지 않는지, 클릭/마우스 오버/터치 차이 확인. 콘솔 오류 기록.
- [ ] 마왕의 손 100% 진입, 시전 차단·귀환·공속·수호·아끼기, 사용 후 게이지, 저장 후 위기 창 재접속 점검.
- [ ] 보스/보상, 1/5/10R 초반, 20/30R 쉬움, 40/60R 보통 및 마지막 결과. 전체 원정을 실제 플레이하지 못하면 도달 라운드/스킵·자동화 여부와 미검증 항목 명시.
- [ ] 저장 호환성: 현 및 이전 테스트 저장본(개인 정보 없는 샘플) 복원, 스킵/저장/재접속에서 보상 및 결과 일치. 기존 저장 원본 유지.
- [ ] 음향/연출 변경 시 실제 청감·시각 확인. 테스트가 호출만 검사했다면 실제 체감은 별도 미검증.
 
## D. 밸런스 변경 시
- [ ] 동일 기준·후보의 시드, 모드, 노드, 정책, 전투/손 사용·배치 조건, 시행 수를 기록.
- [ ] 난이도별 탈락 웨이브·완주율, 성장·행동력·골드·희귀·유물·하트·손 사용량, 역할/종족/혼합 조합 편차 비교.
- [ ] 관련 스크립트 경로: king/dice-audit.mjs, king/relic-audit.mjs, king/formation-audit.mjs, king/army-audit.mjs, king/hand-audit.mjs, king/strategy-runs.mjs. 실행 인자/현 모드(frontline 등)를 소스에서 확인 후 사용. 테스트/코드 시뮬레이션과 사람 플레이를 혼동 금지.
- [ ] 기존과 비교하여 단일 조합만 정답이 아닌지, 성장/실패/회복 리듬과 난이도 목표 확인. 수치 결과만으로 재미 점수 확정 금지.

## E. 완료 및 배포
- [ ] TASKS 원문 각 요구에 VERIFIED 또는 무슨 근거로 BLOCKED인지 기록.
- [ ] `node tools/check-handoff.mjs`; 완료 후보는 `node tools/check-handoff.mjs --release`. 미완료 요구가 활성 표에 남으면 release 옵션은 실패한다. 증거는 사람이 직접/별도 에이전트가 검토한다.
- [ ] 실제 테스트 결과를 아래 양식과 CHANGELOG/PROJECT_STATE에 기록한다. 사용자에게 배포를 요청 받은 경우만 새 버전 경로에 배포. 배포 파일 경로·제목·실제 UI와 SHA 확인.
- [ ] 새 배포에 접속하여 주요 요구를 검증하고, 과거 URL의 기존 파일 보존 확인. 실패·미검증은 공개/완료 보고에 포함.
- [ ] 독립 검수자 또는 별도 검수 패스의 실제 결과를 남긴다.

## 검증 결과 영수증 양식 (각 차수)
날짜/KST · 기준/후보 Git SHA · 요구 ID · 장치/뷰포트 · 실행 명령/시드/난이도/횟수 · PASS/FAIL/BLOCKED · 실제 출력/재현·스크린샷 경로 · 미검증 사유 · 검수자/분리 여부 · 다음 액션. 게임 플레이와 신규 테스트는 이 관리 설정 차수에서는 실행하지 않았다.

## 검증 결과 영수증 — 2026-12-22 (KST) 인수 및 회귀 복구
- 기준 Git SHA: cddb0fd6d09981b3930d05983fc2643dface8613. 후보 브랜치: codex/demon-lord-v0.12.23 (WIP, 실제 게임 v0.12.22). 변경 범위: `king/run.test.mjs`, 관리 문서. 게임 코드/에셋/저장 키/유닛 ID/수치/공개 저장소 변경 없음.
- 기존 Development guard Actions [50836133697](https://github.com/Lozii256/demon-lord/actions/runs/50836133697), 기존 HEAD: npm test 191/193 FAIL, presentation/choreo/roster-art 10/10 PASS, 빌드 PASS. 실패: king/run.test.mjs:110(149≠79) 및 :493(다크엘프 메이지≠다크엘프 마법사). ROSTER_01219 및 실제 실행 코드의 최신 확정 명칭 기준으로 검사만 변경; 형태·이름 수/직업·종족 ID·저장·전투 검증 보강.
- 로컬 Node 24.24.0 / npm 11.21.3: `npm ci --offline` PASS(3 packages, npm의 오래된 http-proxy 설정 및 esbuild install script 안내 경고); `node --test --test-name-pattern='All 149 forms|Upgrade preserves current campaign' king/run.test.mjs` PASS 2/2(7.34초).
- `npm test` PASS **193/193**, FAIL 0, 222.868초. 주사위 첫 굴림 5개 연속 꽝 단계 × 10,000 seed, 족보 46,656개, 저장 재시작 및 보상 중복 방지, 구 유물 충돌 분리 및 종족 4/6·유물 깃발·각인 전투 검사 포함. 사람 완주율 검증은 아님.
- `node --test king/presentation.test.mjs king/choreo.test.mjs king/roster-art.test.mjs` PASS **10/10**, FAIL 0, 6.227초. 140개 일반~전설 독립 외형, 저장 명칭, 보정 표시 및 고유 SVG, 중앙 전열/궁수 위치 920·1144 검증.
- `node build.mjs` PASS. dist/Demon-Lord-v0.12.22.html 7,497,370 bytes, SHA-256 cbf5ec105b8044e055593591c0adcf3763951ab83d113f28e671e678f2589ac1, blob e43f4517c4fd37ba00ff4720a59461d73dc055e1. 공개 경로 blob 7125a1a248acbab3cfaf32d31803733f81dccb33, 7,369,856 bytes, 공개 HEAD 60be834f220c49876d2782f1cd49a3c4195de3b4. 파일 전체를 내려받아 실제 Git blob 해시 일치 확인. JSON importmap 비교: 공통 64개 모듈 모두 일치, 로컬 importmap에만 39개 개발·감사/테스트 모듈. UI 재귀 import 63개 중 누락·차이 0. 로컬 HTML에서 그 39개를 제외한 importmap으로 다시 직렬화하면 공개 HTML과 바이트 단위 동일. 차이는 게임 소스가 아닌 포함 모듈 목록.
- 독립 검수: 별도 검수 에이전트가 기준 cddb0fd의 diff, ROSTER_01219, 실제 dress/branches, save upgrade 검증을 독립 확인. 동일 타깃 테스트 2/2 PASS(32.8초), 직접 열거 149형태/144명칭/149 ID, 일반 다크엘프 job2/lv2/k10 확인. `git diff --check` 및 handoff 형식 PASS. 과거 보고만으로 검증 완료 처리 금지 권고.
- 공개 브라우저 실제 PC 화면(1363×936 캡처): 초기 쉬움 1R, 도감 버튼→도감 모달→닫기, 주사위 한 번 꽝 확정으로 행동력 5→4·표시 0→+10%·권능 5%; 전투 0.0/3.5초 화면에서 자막/타격횟수 없이 중앙 근접 교전·후열 고정·피해 숫자 관찰; 1R 승리(+3 행동력/+2 G), 실제 2R 준비(행동력 7·상승 +10%), 상점 희귀 마왕의 손바닥 이름/효과 표시. 유물 장착은 못 함. 게임 콘솔 오류 캡처 없음, 브라우저 확장 metadata 전송 오류는 별도 관찰. 시드 직접 수집하지 않았으며 실제 사람 샘플 1판/1R만 검증. 반복 녹화·다양한 보스·후반/완주 검증 미실행.
- BLOCKED: 로컬 Playwright chromium.launch(/usr/bin/chromium) 실제 실패: /usr/lib/chromium/chromium 실행 파일 없음(exit 127). 공개 클라우드 브라우저로 데스크톱 확인했으나 로컬 4개 뷰포트/실제 모바일 터치, 유물 획득·장착 호버, 상세 저장/재접속 및 전체 원정·청감은 미검증. 향후 브라우저 환경 설정 후 TEST_PLAN C 재개. 저장/판정 단위 검증과 실제 UI 검증을 혼동하지 않는다.
- `node tools/check-handoff.mjs` 기록 형식 검증; `--release`는 미완료 요구가 남아 있는 동안 의도적으로 차단됨. 신규 공개 배포 및 실제 밸런스 재실험은 요청/승인 없이 하지 않았다.

## 검증 결과 영수증 — 2026-12-22 KST v0.12.23
- 기준 86c7589, 게임 소스 후보 91085a2. [검증·CSV·실측 JSON](validation/v0.12.23/README.md).
- GitHub Actions 50843536784 npm test 193/193, 추가 16/16, build 7,502,301 bytes. 실제 Chrome Playwright 1× 1600×900 PASS, float 41/41, 숫자-only 41/41, 콘솔/pageerror 0, PNG 3장 [artifact](https://github.com/Lozii256/demon-lord/actions/runs/50843536784/artifacts/17455527490). 로컬 build SHA256 42cf3aa6c529fca3fdc37f40ff1d5af6dc3f453ea2b63d36963cb67c0ebce4ef.
- 자동 탐색 node --test --test-concurrency=2는 역사 UI 테스트의 play.html 미생성/과거 실행 경로 등으로 FAIL; 기준 concert87 재현 FAIL. 현 guard 목록 209개 모두 PASS. 전체 역사 테스트 정상화 별도 과제.
- 독립 검수 실제 양방향 후열 추격 3평타 사거리 초과 0, 저장 충돌·쿼터 예외 보완, 게이지 문구/보존 확인. 50+50 최종 seed 정책 동일 기준 쉬움 60%, 노멀 20R 중앙값(클리어 2%). 공개 배포 없음.

## 검증 결과 영수증 — 2026-12-22 KST v0.12.23 600판 봇 비교
- 기준 5c7ce9e / 실행 SHA b874e9e3f5d8449345cc4dfdcec48769ccb5edfe. [Actions 50848619755](https://github.com/Lozii256/demon-lord/actions/runs/50848619755) 12개 50시드 작업 및 병합 성공. 모드·정책별 1~100 각 100판, 원정 600/600. [artifact](https://github.com/Lozii256/demon-lord/actions/runs/50848619755/artifacts/17456659420) SHA256 791ae5665c22124c6f80186ae1e06681bdaf91b6fe192a224587e33572934925.
- PASS: 중복/누락/종료 판정/패배 및 역전 일관성 검사, 이전 단순 정책 2×50 결과 전부 일치, 로컬 6×5 실제 엔진 재실행 30/30 원정 전체 필드 일치; 독립 정책 검수 통과(가상 미래 난수 사용 제거 후). [보고서·CSV](validation/v0.12.23/bot-600/README.md). 게임 코드 불변, 이번 검증은 브라우저/사람 플레이 및 릴리스 검증이 아님.

## 새 기준 및 전투 UI 실측 영수증 — 2026-12-22 KST
- REQ-39~41: 기준 ba91233, [1ddc553 Development guard 50851575187](https://github.com/Lozii256/demon-lord/actions/runs/50851575187) 2개 job success (기존 193개 + 16개 추가, 빌드, PC 기존 Playwright). 최종 뷰포트 보완 후 로컬 실측 [combat-layout](validation/v0.12.23/combat-layout/README.md): 3뷰포트 후속 후보 모두 실시간 행 0, 전장 면적 증가, 숫자-only/gauge/회귀 정상, 에러 0, actual result stats/리플레이 1회 정산/회전 PASS. 별도 8인 세로 테스트 PASS, 기존 41/41 생성 가시·숫자-only, 파멸/추격/저장 PASS. node build.mjs 7,502,563 bytes SHA256 4a708265da15f7e9afccec391dab5ce75ef0061439985c4f740aecaf206cc1a0, 버전 v0.12.23. 전체 역사 테스트는 별도 37 유지.
- [노드 0개 600판](validation/v0.12.23/zero-node-600/README.md), Actions 50851575798 12+1 작업 성공, 600개 원정/시드/무노드 일관성 PASS. 목표 전부 충족하지 않음: 53/91/97, 0/13/61%. 노드 0과 이전 중간 노드 구매 실험 구분. 독립 검수 (1차 UI, 봇 정책, 모바일 viewport 문제)와 후속 실제 로컬 점검. 목표 정합 42, 43 이관. 공개 배포 없음.
- 최종 화면/검증 소스 SHA `0c0b4f42ab326a10829219151dd1dc32a6e8fc97`: [Development guard 50853641332](https://github.com/Lozii256/demon-lord/actions/runs/50853641332) 2/2 jobs success (기존 193개 + 기존 최신 16개 + 정책 3개, build 및 실제 기존/3뷰포트/8인 Playwright 모두 성공). [브라우저 스크린샷·JSON artifact](https://github.com/Lozii256/demon-lord/actions/runs/50853641332/artifacts/17460961101). 공개판 미변경. 후속 커밋은 이 검증 영수증만 기록.

## 2,000판 조합 검증 영수증 — 2026-12-22 KST
- 기준 ec435adb7a51064484f5e8e79fe0f69f0b72adf0, 실행 dd45e509bdab500df939ad4cdc091a031af31324. REQ-44~46. [Actions 50863983662](https://github.com/Lozii256/demon-lord/actions/runs/50863983662) 40×50 + merge 성공. 시드/원정 종료/0노드·pact 없음/목표·실제 편성 검사 포함. artifact 17465800527 로컬 SHA256 일치, 전체 6개 표 동일, 각 조합 seed1 실제 재실행 20/20 전체 JSON 일치.
- 독립 검수 composition_review: 20종 목표 열거 및 실제 행동 경로/보존, 적 사망 지표 수정 후 실행. 전투 통계 down의 한계(귀환 이후 재사망)와 고정 편성 선택·성장 혼입 명시. [상세 결과](validation/v0.12.23/composition-2000/README.md).
- Development guard 50863983496 2/2 성공(회귀 및 실제 브라우저 QA/빌드), 게임 원본 차이 없음. 역대 자동탐색 node --test 실패 이력 별도 REQ-37 유지. 이 검증은 PC 전체 사람 플레이 및 출시 승인 아님. 공개판 보존.


## 검증 영수증 — 2026-12-22 KST v0.12.24
- 기준 7b771ed6e9c105db6e98dbd420708335524a1ca3, 실측 후보 a19ff425d2f4e458212c89df6ecd84d40d5a7ecb. REQ-47~50, [실측·재현 및 원시 artifact SHA](validation/v0.12.24/README.md). 독립 balance_review: 전체 149 형태, 치유 적용, 모든 모드 보스 범위 검토. 신규 4개 테스트 PASS.
- Guard 50868466381 성공 2/2 jobs, npm test 및 최신 명시 테스트 PASS; standalone 7,505,615 bytes / v0.12.24, 브라우저 PC 실제 숫자 42/42, 오류 0, 저장 이전 true, 돌격, 마왕의 손 및 기존 layout/8인 검사 PASS. 역사 전체 node --test 미해결 REQ-37 별도 유지.
- Pilot 50867577975 성공 1200판; Final 50868466394 성공 2600판; ZIP 검증 및 로컬 26판 전체 JSON exact. 20/40R 목표 35~45% 충족. 전체 승률 변화/잔존 편차·이전 목표 차이 기록. 실제 사람 플레이 및 노드 성장 미검증, 사용자 배포 요청 없음.

## 2026-12-22 · v0.12.25 REQ-51~53

- [검증 기록](validation/v0.12.25/README.md). 10ea2e0에서 분기한 9473273. 별도 검수에서 역할 한정, 외부 효과와 회복 보존, 저장·화면 연동을 확인했고 심판 설명 보완 제안을 반영했다.
- Node 24.24.0에서 `npm test` 193/193. `node --test king/presentation.test.mjs king/choreo.test.mjs king/roster-art.test.mjs king/v01223.test.mjs tools/bot-audit-zero.test.mjs king/v01224.test.mjs king/v01225.test.mjs` 25/25. 기존 149형태 검사의 비사제 공격력 불변 조건을 새로 승인된 데몬 12형태에 한해서 바꾸고 기존 사제 31형태와 체력 20형태, 미대상 수치, 실제 중독·직격과 스킵 동등성을 검증했다.
- `node build.mjs` 결과 v0.12.25 단일 HTML 7,507,679 bytes. Development guard 50878488202 두 작업과 밸런스 50878488158 통과. PC 오류 0건, 숫자 42/42, 호버·돌격·마왕의 손·이전 저장 재접속 확인. 사용자 실제 완주와 Steam 패키지 검증은 하지 않았다.
- 과거 검사 전체의 정상화는 REQ-37로 남아 있다. 구형 concert87 단독 재현은 play.html ENOENT. 미완료로 인한 출시 차단은 유지한다.


## 2026-12-22 · 기획 담당 인수 REQ-54~56
- 기준 `d9cdebfa1d4a71bc724c6ce86c1aa5296d167295` 원격 브랜치와 관리 문서, 주요 실제 기획 관련 원본 모듈 및 v0.12.25 기존 검증 보고서를 대조. 기존 공개 저장소 gh-pages HEAD 60be834 재조회.
- 신규 게임 변경 없음. 기존 테스트 결과는 이전 차수 기록이며 이번에 새로 실행한 결과로 간주하지 않는다. 실제 플레이·신규 밸런스 실험·독립 구현 검수는 수행하지 않음. 관리 인수 기록에 한하여 handoff 형식 검사 및 변경 경로 대조.

## 2026-12-22 — 아트·UI/UX 역할 인수 (REQ-57~61)
- 기준 d9cdebfa1d4a71bc724c6ce86c1aa5296d167295. 최신 관리 문서와 디자인 관련 정적 코드 확인. 새 디자인·코드·에셋 변경 없으므로 실제 빌드/브라우저 조작/청감/전투 회귀는 이번 차수에서 실행하지 않음. 이전 영수증을 새 테스트로 간주하지 않음.
- 향후 승인된 화면 개선 전후에 PC 1600×900·1280×720(1920×1080 추가 권장), 마우스/키보드, 한글 명칭 잘림, 툴팁, 등급·역할 식별, 연출 겹침, 동작 줄이기·사운드 설정, 실제 청감 확인. 동일 시드 판정 및 저장/스킵/리플레이 보존을 별도 확인. 기존 모바일 기능 임의 제거 및 공개판 배포 금지.
- 임시 문서 스냅샷에서 `node tools/check-handoff.mjs` PASS (활성 61개, 미완료 22개). 기록 형식 점검이며 게임 실행·출시 검증은 아님.

## 2026-12-22 · 밸런스 분석 담당 등록 (REQ-62~66)
- 역할 인수 기준 d9cdebf, 최신 실제 게임 실측 9473273. 기존 보고서/실험 도구와 balance-v01224.mjs → battle.mjs의 적용 경로를 읽었다. 관리 문서만 갱신. 신규 봇 원정 0판, 고정 전투 0건, 인간 플레이 0판. 엔진 재실행·브라우저 QA 없음; 기존 테스트 합격을 신규 검증으로 간주하지 않는다. 동일 시드 및 조건·원본 로그·분모·마왕의 손 귀속·인간/자동화 구분은 후속 실험별 요구에서 검증한다.
- 문서 검증: 저장소의 `tools/check-handoff.mjs`를 관리 문서 임시 사본에서 실제 실행하여 66개 활성 요구, 미완료 22개로 정상 형식 통과. `--release`는 기존 미완료로 차단됨. 독립 에이전트 미사용; 별도 문서 대조 및 원격 커밋 변경 범위 확인으로 검수한다.

## 검증 영수증 — 2026-12-22 KST 프로그래머 역할 착수 (REQ-67~69)
- 확인 기준 `d9cdebfa1d4a71bc724c6ce86c1aa5296d167295`; `git status --short --branch`, `git log -1 --oneline`, `git fetch --prune origin`, 원격 브랜치와 package.json 확인. 작업 전 clean status. 동시 기획·아트·밸런스 담당 문서 갱신 `3f8f80e95f6ad62ff2b6c958cae1aaddd5610856`까지 보존. 공개 HEAD 및 v0.12.22 파일 blob은 기록과 일치.
- 기존 기준 `node tools/check-handoff.mjs` PASS(53개 요구, 미완료 21개), `--release`는 미완료에 의해 정상 차단. 신규 게임 구현이 없어 빌드·자동 게임 회귀·실제 플레이·별도 구현 검수는 미실행. 이전 테스트 영수증을 이번 통과로 간주하지 않음.

## 2026-12-22 · 총괄 자료 인수 REQ-70~74
- 원격 HEAD 87e71a7b830c9291a751d26c3620813cb5765049, 실제 게임 9473273; Git clone/fetch 및 git fsck PASS, 최신 297개 파일 인수. GitHub Actions 50878488202/50878488158 success 재확인. 원본 17471247009/17472036508 ZIP CRC 및 기록 SHA-256 일치. 공개 HEAD/blob 동일 재조회.
- Node v24.24.0에서 실제 node build.mjs PASS: 7,507,679 bytes, SHA256 30779b342ef1554b3e2cb122c51afe83c7d2a95b85a5c3e01e826bb2ef8b33b0(직전 검증 빌드와 동일). npm ci --offline ENOTCACHED(playwright-core 1.66.1). 신규 브라우저/원정/사람 플레이 미실행.
- 기존 요구 69행 및 역할별 기록 불변. 관리 문서만 수정. 이번 총괄 요구 5행 추가, 그중 브라우저 의존성 준비 1건 BLOCKED. 기존 게임 테스트 및 배포 차단 그대로 유지.
- 관리 기록 자체 실제 검사: `node tools/check-handoff.mjs` 74행/미완료 23행 exit 0; `--release` 23행 차단 exit 1(예상 정상). `git diff --check` PASS. 구현 변경 범위 없음.

## 2026-12-22 · 총괄 멀티 에이전트 운영 검증 절차 (REQ-75~86)
- 기준 4da5f462126f0d9b95fa5c24cfafead9ad484667. 사용자 지정 10단계 및 도구 사용 불가 시 대체 절차·보호 조건을 AGENTS에 등록, ID별 문서 수락 기준 대조.
- 미래 작업의 검증 기록에는 담당 REQ, 에이전트/역할·범위·기준 SHA, 개발 diff, 독립 검수 및 실제 실행 증거와 결과, 실패/재작업/재검증, 마지막 미완료 및 공개 배포 여부를 포함한다. 문서 설정 검증과 실제 게임 시험은 분리하며 신규 게임 테스트를 실행한 것으로 기록하지 않는다.
- 독립 QA 하위 에이전트 policy_qa 실제 읽기 전용 검수 PASS: 기준 4da5f46, 기존 74개 요구 불변 및 신규 12개 요구 대응, 관리 파일 5개만 변경, git diff --check exit 0, handoff 86행/미완료 23행 exit 0, release guard 기존 23개 차단 exit 1(예상). 별도 게임 실행 없음. 수정 필요사항 없음.

## 2026-12-22 · 사제 전직·쉬움 분석 검증 (REQ-87~89·94)

- 기준 76a6755e82e36857894cbfc223c6a2129b8a48ba / 엔진 9473273. 변경 범위는 관리 문서와 [실험·원자료·실행 명령](validation/v0.12.25/priority-1/README.md)이다. 게임 파일과 승인된 설정, 배포 경로는 불변이다.
- 총괄이 REQ 등록·쉬움 원정·후보 및 최종전 비교·취합·문서 통합 담당. priest_trials는 별도 작업 폴더에서 원본 사제 전투 440건, balance_review와 candidate_review는 읽기 전용으로 조정 범위·전직 안내와 대안 검토. independent_audit와 final_review는 개발과 분리된 독립 검수 및 재실행 담당이다.
- Node 24.24.0에서 `node --test king/v01225.test.mjs tools/bot-audit-zero.test.mjs` 5/5 통과. 총 단일 표적 5×440, 0노드 쉬움 11×120, 보통 60R 고정 4×94건을 집계했다. 실패·부분 실행 및 중복 재실행은 제외했다. check.py의 기존 두 ZIP SHA-256, 이전 100판 및 현행 100판 전 필드, 94개 기록 경로, 전체 집계 대조 통과.
- 검증 도구 수정 내역. 첫 생명 대조에서 밀서 회복 138건을 누락해 실패했다. 시드별 지역·승리·기존 피해를 반영했고 QA가 story·answer 호출로 별도 확인했다. 선택 실험 문자열 문법 오류와 후보별 기준값을 분리하지 않은 단독 전투 검사를 고쳐 다시 실행했다. 초기 중단된 성급 비교 묶음은 전부 새로 실행했다.
- 독립 검수에서 단일 표적 2,200건과 60R 현행·세 후보 376건, 11조건 쉬움 시드 1·21001 표본 22건 대조 일치. 현행 최종전은 이전 CSV 공통 8개 결과 필드를 대조했다. 신규 수치 적용 및 새 UI, 실제 사람 플레이·PC 안정성·전체 회귀는 미실행이다.
- 이번 기록 검사 `node tools/check-handoff.mjs` 94행/미완료 27행 통과. `--release`는 미완료 27건으로 종료 1, 배포 차단 유지. REQ-90~93 대기. 후속 PC 시험에서 기존 1·3번 시드 양 경로와 새 시드, 저장 복귀, 권능, 배속과 스킵·리플레이 동등성, 해상도별 전직 안내를 확인한다.

## 2026-12-22 · 사제 전직 안내 및 조건부 C 검증 (REQ-95~100)

- 기준 9014a1f, 안내 구현 47ce12f, 테스트 글꼴 보완 e227375. 총괄이 요구 등록·원정·통합·증거 대조를 맡았다. promotion_dev가 king/ui.mjs와 king/style.css 구현, browser_tests가 별도 Playwright 시나리오 작성, combat_trials와 reward_trials가 분리된 실험을 수행했다. release_qa 및 check_result가 코드·원자료·정산과 실제 브라우저 결과를 독립 검수했다. 공유 파일 통합 및 개발 브랜치 반영은 총괄이 수행했다.
- [보고서와 실행 명령](validation/v0.12.25/priest-review/README.md). 단독·다수·고정 편성 전투 1,280건, 신규 시드 자동 원정 500판, 보상 원정 240판, 합성 정산 144쌍을 확인했다. 별도 기록·스킵 대조 320건, 독립 17R 역병 검수 64건, 49번 시드 보상 역효과 재현. 17R 승→패 5건을 모두 재현해 REQ-96 적용 보류. 새 평타·기술·각인 후보는 적용하지 않았다.
- 로컬 Node v24.24.0에서 빌드 및 관련 9건 통과. 로컬 Chromium은 래퍼만 존재해 GitHub에서 브라우저 시험을 수행했다. [첫 실행](https://github.com/Lozii256/demon-lord/actions/runs/50888810976)은 조작을 통과했으나 캡처에 한글이 네모로 나타났다. 개발 검증 환경에 한글 글꼴 설치와 렌더링 검사를 추가하고 [다시 실행](https://github.com/Lozii256/demon-lord/actions/runs/50889424036)했다. GitHub 회귀 193/193 및 25/25 통과, 빌드 7,510,172바이트로 로컬과 SHA-256 일치.
- [브라우저 원시 결과](validation/v0.12.25/priest-review/promotion.json) 11/11 통과, 오류 0. PC 1280×720 키보드·1600×900 마우스, 모바일 390×844·844×390 터치, 치유 전직 0·1·2명과 다른 종족·3성 비교. 안내가 표시되는 9건에서 한글 글자 구별 및 배율과 역할, 전체 11건에서 저장과 재접속 일치. 캡처 PC·세로·가로 한글 및 선택 버튼 확인. 증거 ZIP 17476263509 CRC 정상, SHA-256 40365c2984cd9e5ae456447eb34bb2fbf3dc8b44d050b1bcea5a72c956b8a00f.
- 실제 사람이 PC에서 처음부터 완주한 횟수는 0이다. 전직 UI가 실제 선택에 미치는 영향은 미검증. 관리 문서 검사 100행/미완료 28행 통과, 출시 검사는 28개 미완료로 종료 1. 공개판 배포 없음.

## 자동 밸런스 탐색 · 2026-12-22 KST · REQ-101~103

[자동 탐색 및 검증](validation/v0.12.25/auto-search/README.md). 개발 브랜치 `codex/demon-lord-v0.12.25`, 기준 94f561d, 탐색 f47136f, 첫 검증 56fcb0a, 후속 검증 12db3b5. 결과 기록 SHA는 `git log -1 --format=%H -- docs/validation/v0.12.25/auto-search/README.md`에서 확인한다.

- [x] [탐색](https://github.com/Lozii256/demon-lord/actions/runs/50890865959)으로 18조건 원정 3,600판, 전투 11,520건, 재전 1,692건 실행. 전직 하락과 승→패·합계 감소를 우선 점검했다.
- [x] [p09 검증](https://github.com/Lozii256/demon-lord/actions/runs/50891748430) 43001~43100 원정 5,200판, 전투 1,280건. 17R 시드 41001, 등급 1, 직업 3의 승→패를 기록과 스킵에서 재현했다.
- [x] [후속 검증](https://github.com/Lozii256/demon-lord/actions/runs/50893255986) p13 고정, 44001~44100 원정 5,200판. 6후보와 현행에 기존·신규 전투 8,960건. p13은 별도 100시드에서 쉬움 단순 32→39승이며 고정 94편성 점유율 26.53%다. 전직·고정 전투는 두 묶음 통과.
- [x] `node --test tools/balance-search/model.test.mjs` 4건, `python3 -B tools/balance-search/test_score.py` 3건, `python3 -B tools/balance-search/verify.py` 원자료 확인, 별도 Python 검산. [개발 회귀](https://github.com/Lozii256/demon-lord/actions/runs/50893255892) 193+25건, 빌드와 자동 브라우저 통과. 인수인계 형식 정상. 출시 검사 미완료 28건 차단 유지.
- [ ] 사람 PC 원정·성장 후 노드 및 실제 적용 검증은 별도다. 승인된 추가 밸런스 변경이나 배포는 없다.

## 2차 사제 탐색과 쉬움 최종전 · REQ-104~107 · 2026-12-22 KST

[P13 2차 탐색과 30R 원인 분석](validation/v0.12.25/split-search/README.md). `codex/demon-lord-v0.12.25` 기준 5d361d6. 1737cba 최초 실패 후 f8231df 수정 및 탐색, 85b6872 후보 고정과 검증. 결과 기록 SHA는 `git log -1 --format=%H -- docs/validation/v0.12.25/split-search/README.md`로 확인한다.

- [x] 신규 조합 20개, 현행 및 P13을 51001 계열 4,400원정·42,240전·60R 고정 2,068건으로 검증했다. 첫 실행의 단계 인자 누락을 수정하고 결과를 전부 다시 생성했다.
- [x] 52001~52100에서 4조건 10,400원정, 53001~53016 전투 5,120건을 측정했다. 쉬움 단순 100판에서 현행 25승, P13 33승, s14 32승, s13 31승이다. 독립 전투 검사에서 s14는 통과, s13은 통과했다.
- [x] 30R 관측 원정 400건의 원본 대조, 현행 손 선택 85쌍의 이벤트 및 3개 대표 사례 대조. `verify2.py`와 별도 검산, 실험 도구 Node 9건, Python 3건, [회귀·브라우저](https://github.com/Lozii256/demon-lord/actions/runs/50897793875) 193+25건과 빌드 통과. 출시 검사 기존 28건 차단 유지.
- [ ] 사람 플레이와 실제 수치 적용은 별도다. 이번 검증으로 게임 목표 달성을 선언하지 않는다.

## 2026-12-22 KST · v0.12.25 P13 · REQ-108~110

개발 기준 b2d0d9e, 실측 c13fc62. [P13 적용 검증](validation/v0.12.25/p13/README.md)에 명령과 결과, 44021 재현 파일 및 실행 해시를 보관했다.

- REQ-108. 기본 193/193, 지정 26/26, 별도 16/16(중복 있음). 실제 149개 형태를 구분하고 12개만 변경됨을 확인했다. 전투 기록·스킵, 외부 피해·중독 귀속, 보스와 20R 경험치를 대조했다.
- REQ-109. 4개 화면 크기 전직 선택과 저장 복귀 12/12. 세 공격 전직의 재접속 후 1R 실제 통계 및 승패가 일치했고 페이지·콘솔 오류 0건이다. 구 저장 슬롯 보존과 복귀, PC·모바일 전투 영역도 확인했다.
- REQ-110. 새 개발판의 실제 원정 5,200판 중 52001~52100의 2,600판, 상세 추적 100판, 전직 전투 3,200건 및 60R 94건의 전체 출력이 실험과 일치했다. 나머지 1~100의 2,600판은 별도 구 기준과 대조했다. 실험 1·2차 재검산도 통과했다.
- 첫 검사에서 44021 승리 단언이 실패했다. 구 비교군의 승리 검사는 유지하고 실제 P13과 실험 P13의 패배·52014 승리·44002 미도달을 재검증했다. 밸런스 위험으로 기록한다. PC 사람 플레이 REQ-90과 기존 출시 미완료 28건은 남아 있다.

## 2026-12-22 KST · 쉬움 PC UI 30R · REQ-74, 90, 111~115

[검증 보고·검산 명령](validation/v0.12.25/pc30/README.md) · 063ceb1, 게임 c13fc62, Node 24.24.0. 격리 Playwright Core 1.66.1 및 Chromium 158.0.8127.0을 확보했다. 기존 시스템 브라우저 경로나 저장소 의존성을 바꾸지 않았다.

- AI의 키보드·마우스 조작 1600×900, 18R 1280×720. 새 쉬움 4178002180에서 9전 전체 재생·20전 게임 스킵·18R 재접속 정산. 시간 초과 3건은 해당 버튼·대화·특화 화면에서 재개했다. 페이지 및 콘솔 오류·경고 0건, 저장 스냅샷 12쌍 동일.
- 독립 QA가 전투 직전 사본 30개를 재생해 정산 후 데이터·통계·보상 일치와 이중 정산 방지 30/30 확인. 전직 4분기, 20R 96조건, 30R 4조건 및 본 원정 검산 결과 파일 6개를 압축 원본에서 다시 생성해 모두 바이트 대조했다. 새 프로필 6개로 표시 문구 재현. 별도 브라우저 회귀 3개 통과.
- 미수정 REQ-116~119. 20·30R 사거리 밖 근접 공격 정체, 파멸의 개인 피해 합산, 10R 권능 대기 중 정산 확정 문구, 사제 3성 전직 선택 정보 부족. 수정 시 기존 시드·기록·스킵과 새로운 시드를 함께 재검증한다.
- 인수인계 검사 119개 활성, 31개 미완료로 출시 검사 차단. 보통 완주·실기기·사람 평가 미검증. 게임 수치 및 공개 배포 변경 없음.

## 2026-12-22 KST · 보스전 접근 및 PC 개선 · REQ-116~120

[실행 명령과 원자료](validation/v0.12.25/pc-fixes/README.md). a413d65 기준. 총괄이 전투·통합, 별도 개발자가 UI, 독립 검수자가 코드·전투, 별도 담당자가 브라우저·자동 탐색을 분담했다.

- 신규 보스 검사 5건은 기준본에서 실패, 최종 통과. 128조건씩 기록·스킵·중복 정산 확인. 20·30R 외 28개 원편성에서 프레임·이벤트·통계 일치. 보스전에서 동시 사망 등으로 거리 38건 미판독.
- Node 24.24.0 기본 199/199, 추가 26/26, 자동 탐색 9/9. 종전 44021 등이 실제 결과와 달라져 원래 시드를 유지하고 52001 역전, 52098 미도달을 추가 대조했다. 일반전 부작용이 있던 중간안은 제외했다.
- Chromium 158 독립 UI 26/26, 별도 권능 UI 회귀 통과. 1280·1600·390·844 너비, 전직·복귀 13건, 구 저장·무피해 손 등 포함. 단독 파일 열기·30R 준비본 재생·결과 재접속 확인. 구 전투에서 별도 파멸 근거가 없으면 MVP를 표시하지 않는다.
- 800원정 및 양쪽 각 전직 1,280전·고정 94편성. 목표 초과 정책은 BALANCE 참조. 전체 활성 120건 중 미완료 27건으로 출시 차단. 실제 사람 평가와 출시 완료는 별도다.

### c4c893b 원격 재검증 · REQ-120

- [개발 검사](https://github.com/Lozii256/demon-lord/actions/runs/50944266070) 두 작업 성공. 기본 199건, 추가 26건, 실패·건너뜀 0건. 브라우저 실행 증거 업로드 확인.
- [c13fc62 원본](https://github.com/Lozii256/demon-lord/actions/runs/50902590032/artifacts/17482382891)과 [c4c893b 원본](https://github.com/Lozii256/demon-lord/actions/runs/50944266072/artifacts/17500225492)의 balance-v01225-complete ZIP SHA256은 각각 `f759e23a521e4e6240f3963e6a6d9b6b1243e11793660780a86d51785f0d23ab`, `d897877bd3d699e0c3ed2f59da2bd5e9e012f2f636443f5fd1334860b827ffef`. 두 실행의 봇·조합 도구와 집계·계획·워크플로 동일.
- 압축을 푼 각 폴더에서 `python3 tools/aggregate-balance-v01224.py`에 all-raw 및 새 결과 폴더 경로를 넘겨 재집계했다. 두 CSV씩 원격 report와 바이트 일치. JSONL에서 build 또는 mode-policy와 seed를 묶어 26개 조건, 각 시드 1~100 누락·중복 없음을 확인하고 win을 대조했다. [조건별 대조](validation/v0.12.25/pc-fixes/paired-1-100.csv)에서 승→패 0쌍, 패→승 572쌍. 사람 플레이 평가는 여전히 미완료다.

## 2026-12-22 KST · REQ-121~124 보통 조합 검증

- [실행 명령·원자료](validation/v0.12.25/four12/METHOD.md) 기준 d7945db. 기본 100판이 이전 원본과 바이트 일치. 별도 100시드 및 동일 시드 대안까지 2,200판. 준비 사본 재전 2,697회, 18R 기록 재생 508회 별도. 7개 압축 자료의 해제본 일치와 CSV 5개 재생성 확인.
- 전열 판정과 사거리, 권능의 가장 앞선 열 조건을 구분했다. 배치 검사에서 UI와 동일하게 신화 사제를 치유 가능자에서 제외하도록 연구 분류를 정정했다. 해당 400전 중 신화 사제 포함 0건. 423개 준비본 전체를 다시 실행해 정정 전 결과와 바이트 일치했다.
- 독립 QA가 기본 회귀 199/199, 기준 원정 1·10, 14·71041 시드 표본 재현 및 대조를 수행했다. [브라우저 기록](validation/v0.12.25/four12/browser.json)에서 시드 1의 18·19R을 별도로 재생해 게임 결과와 각 24항목 일치, 페이지 및 콘솔 오류 0건. 사람 플레이와 실제 출시 검증은 미완료다.

## REQ-125~130 · 전열 안내와 보통 조합 검증 · 2026-12-22 KST

[실행 명령·분담·화면·원본](validation/v0.12.25/frontline/README.md). 시작 d03b7c8, 반영 커밋은 `git log -1 --diff-filter=A --format=%H -- king/frontline-note.mjs`로 확인한다.

- Node 24.24.0에서 기본 199, 추가 26, 탐색 9건 통과. 독립 검수에서 역할 조합 10,281건, 실제 교체·복원 1,788건, 병사 선택 1,008건 확인. 안내 전후 6쌍 원정이 라운드별 결과와 저장 상태 대조를 통과했다.
- Chromium 158의 수정 전후 10가지 교체 사례, 최종 20화면과 별도 준비본 6사례를 재생했다. 844×390 화면의 버튼 밀림과 영입 대기 중 불필요한 안내를 수정해 재검증했다. 실제 가디언 교체·취소 후 재접속과 전투, 17R 마우스 이동과 승패, 원거리 안내, 꺼짐 설정을 확인했다. 콘솔 오류 0건.
- 고정 1,790전과 배치 635전, 실제 영입 200쌍, 원거리 400전의 3,304회 대조, 보통 정책별 200판을 별도로 집계했다. 인간 Windows 난이도·재미, 미완료 요구 27건 및 출시 판정은 열어 둔다.

## 보통 원거리 생존 18R · REQ-131~139 · 2026-12-22 KST

[기준 fb7188d와 검수 자료](validation/v0.12.25/ranged18/README.md). 1~100 및 71001~71100으로 초기 탐색, 73001~73100으로 1차 검증 및 다른 편성 탐색, 미사용 74001~74100으로 최종 검증. 시드와 준비본을 섞어 세지 않는다.

- 원본 17~19R 400전과 18R 치유 동시성 140전, 전투 배치 852전. 자동 탐색 235개 준비본 × 90조건, 1차·2차 각 510전에서 효과 범위 비교. 1차 700쌍·최종 300세트의 전 원정에서 실제 영입과 권능, 생존·승패·성장 자료를 확인했다.
- 별도 검수자가 기존 기본 199·추가 26·탐색 9건과 깨끗한 기준 커밋의 빌드 일치를 확인했다. 새 탐색 범위 테스트 3건 통과. A·B별 기록 켬·끔 68쌍과 미적용 33쌍 원본 정산 대조, 혼합 편성 415전 직접 재생 및 순위 90행 재계산. [시드 73075](validation/v0.12.25/ranged18/seed73075.json)에서 추가 행동력으로 배치가 바뀌며 20R 역전패·조기 탈락을 확인했다.
- `python3 -B tools/balance-search/ranged18/verify.py`, `python3 -B docs/validation/v0.12.25/ranged18/check-b.py`로 검산한다. 사람 PC 체감·장기 성장·수치 채택·출시 판정은 미완료다. 현재 게임 모듈과 공개 빌드는 변경하지 않았다.

## 보통 원거리 3차 원정 · REQ-140~145 · 2026-12-22 KST

기준 0dbf41e · [최종 결과](validation/v0.12.25/ranged3/README.md) · [검증 명령과 원본](validation/v0.12.25/ranged3/METHOD.md).

- 개발 관리·실험 통합은 총괄, 사제 1,300원정과 패인 200원정은 각각 별도 담당, 엔진·원본 검수는 독립 QA가 맡았다. 게임과 저장·그래픽·배포는 수정하지 않았다.
- 기본 199·추가 26·탐색 9·기존 원거리 3건 통과. 새 `node --test tools/balance-search/ranged3/ranged3.test.mjs` 3건 통과. 독립 QA의 84조건 처음부터 진행·복원·19R 중단 일치, 정산 3,043건, 피해 처리 1,097,934건 확인. 초기 도구 검수에서 대조군 목록을 보완하고 전체 144개 실행 목록과 합성 전투를 재검증했다.
- `python3 -B tools/balance-search/ranged3/verify.py`와 `python3 -B docs/validation/v0.12.25/ranged3/qa/recount.py docs/validation/v0.12.25/ranged3 all`로 독립 검산한다. 탐색과 검증·혼합 14,791경로 61,919전, 추가 확인군 244경로 909전, 주 검증과 혼합의 보스전 5,636전 직접 개입 0건. 원정·라운드·시드 쌍 표는 각각 43·3,442·264행이다.
- 기준 빌드 7,525,685바이트 SHA256 `5287b6bfef9f2bd4516060664fa0ef17b2c6e31d43a66fd8a35f4a74dad5a7d4`. 원격 CI 결과는 해당 커밋의 Development guard에서 확인한다. 사람 PC 난이도·재미와 실제 반영은 미완료다. 출시 검사는 기존 미완료 28건으로 차단된다.

## 2026-12-22 KST · 원거리 전열·표적 선택 · REQ-146~150

[기준 dec79e9 및 재현 절차](validation/v0.12.25/front-focus/METHOD.md) · [원본 검산](validation/v0.12.25/front-focus/qa/recount.json) · [후속 검산](validation/v0.12.25/front-focus/qa/carry-check.json)

- 총괄은 전투 분기·원정·시간창·후속 조준 비교, 전열 담당은 현행 300원정 560전 계측, 밸런스 담당은 보호·치유 강도 952전과 첫 처치 후 413전을 맡았다. 독립 QA가 원본과 게임 결과를 검산했다. 동일 표본 재실행은 독립 원정 수에 더하지 않는다.
- 기준 회귀 240건(199+26+9+3+3)과 새 검사 4건 통과. 순수 엔진 13원정 115전 정산 전후 해시, 복원 52조건, 599개 준비 상태 3,594전, 첫 5초 원본 2,396전 대조. 초기 자료 처리 시 압축 종료 전 읽기 실패는 압축 검사 후 원본 전체 재검산으로 해소했다.
- 새 원정·혼합군 3,258경로 29,110전 중 보스 5,207전 직접 개입 없음. 후속 744경로 5,159전에서 18R 단독 실험 666전이 일치하고 보스 912전 직접 개입 없음. `node --test tools/balance-search/front-focus/front-focus.test.mjs`와 `python3 -B tools/balance-search/front-focus/verify.py`로 재확인한다.
- 기준 빌드는 7,525,685바이트, SHA256 `5287b6bfef9f2bd4516060664fa0ef17b2c6e31d43a66fd8a35f4a74dad5a7d4`. 원격 검증은 해당 결과 커밋의 Development guard 참조. 사람의 실제 플레이 체감, 수치 채택 미완료. 출시 검사는 기존 28건으로 차단된다.

## 2026-12-22 KST · 보통 60R 성장·생존 검증 · REQ-151~156

`codex/demon-lord-v0.12.25` / 기준 be8ac990dc9feb7d3e0d8486f88c5d272efe1ecf. 결과 SHA 조회는 `git log -1 --diff-filter=A --format=%H -- tools/balance-search/growth26/engine.mjs`. [방법](validation/v0.12.25/growth26/METHOD.md) · [독립 검수와 명령](validation/v0.12.25/growth26/qa/README.md).

| 담당 | 독립 작업과 근거 | 결과 |
|---|---|---|
| 성장 연구 | ledger 전용 사본에서 이전 원정과 전투·아군·적 구성을 대조 | 420원정, 1,648전, 일반전 945쌍 |
| 생존·조준 | gap과 precise 별도 사본에서 전투 재생 및 평타 대기열 검사 | 303쌍, S 300원정·합성 입력 17건. 평타 표적 변경 9,468회, 보호 계열과 사거리 위반 0회 |
| 총괄 개발 | growth26 도구, 원본과 표, 6개 관리 문서 통합 | 24안, 검증 4목표와 혼합·유동 4목표. 총 2,755경로에서 21R 이후 25,351전. 보스 4,455전 직접 개입 0 |
| 독립 QA | 별도 기준 사본과 qa 폴더에서 엔진 원정·정산·복구 및 표 대조 | 원본 12원정, 복구 14건 일치. 순위 등 5표 53,225개 값, 목숨과 S 3표 30,117개 값 일치. 60R 종료 별도 재실행 |

- 총괄 재실행에서 기본 199·추가 26·탐색 9·기존 원거리 10·신규 4개, 총 248건 통과. `python3 -B tools/balance-search/growth26/verify.py`로 16개 표·JSON을 재생성하고 독립 검산과 60R 종료를 재확인했다. 기준 및 연구 도구 포함 빌드 7,525,685바이트, SHA-256 `5287b6bfef9f2bd4516060664fa0ef17b2c6e31d43a66fd8a35f4a74dad5a7d4`.
- 검증 중 60R에 목숨 2로 들어가 패배한 경로를 발견해 마지막 라운드는 남은 목숨과 무관하게 종료하도록 집계 검사를 바로잡았다. 시드 80032에서 2→1 종료, 80093에서 승리 2→2 종료를 확인했다. 게임 규칙은 바꾸지 않았다.
- 초기 테스트의 모듈 선로딩 때문에 연구 주입 검사가 실패했다. 초기화 뒤 표적 모듈을 읽도록 검사 코드만 수정 후 재실행했다. R의 고유 조준 간섭은 S로 추가 검증했다. S 표적과 표시 불일치 위험이 있으며 실험 UI 및 사람 난이도는 미검증. 적용·출시 보류.

## 2026-12-22 KST · v0.12.25 · 17~19R 연패 · REQ-157~163

기준 `codex/demon-lord-v0.12.25` / `4bbe959e71a6d7e48f8acfbebc44ef89f0e6fd9e`. 결과 커밋은 `git log -1 --diff-filter=A --format=%H -- king/ranged-advice.mjs`로 확인한다.

| 담당 | 범위와 독점 작업 경로 | 실행 결과 |
|---|---|---|
| 총괄·개발 | king의 추천 모듈과 기존 문구 2곳, tools/balance-search/streak19, 본 실험·통합·관리 문서 | [탐색과 재검산](validation/v0.12.25/streak19/METHOD.md). 최종 목표 300쌍과 대조 120쌍. 검증용 원본에서 표 10개 재생성 |
| 배치·PC 시험 | 별도 사본의 position*, ui-* | [3,072전](validation/v0.12.25/streak19/position.md) 후 개발 빌드 [Chromium 8건](validation/v0.12.25/streak19/ui-pc.md) 통과. 추천 칸, 실제 드래그, 공격·치유, 귀환, 저장·새로고침 및 보스 안내 대조. 콘솔·페이지 오류 0건 |
| 위기 분석 | 별도 사본의 hand* | [위기 20회](validation/v0.12.25/streak19/hand.md), [추가 300쌍](validation/v0.12.25/streak19/hand80.md)을 기존 정책과 대조 |
| 독립 QA | 격리된 기준 코드, qa/ 검증 파일만 담당 | [검수 기록](validation/v0.12.25/streak19/qa/README.md). 586전 재현, 11개 파일 해시와 63,663개 셀 검산, 이전 400경로의 1,006전 대조 |

기본 199, 추가 26, 탐색 28건 통과. 신규 5건은 탐색 28건에 포함된다. 기존 전열 회귀는 1,008개 선택과 6개 이동 시퀀스를 확인했다. 빌드는 7,528,448바이트, SHA-256 `cf2b9b4a581cf29317a87ed056ccdc982ff880e6439c1307fdf7e3811aafa225`. 출시 검사는 기존 미완료 28건으로 차단된다. 사람 플레이, 모바일, 완주율 개선은 검증 완료로 처리하지 않는다.

```bash
npm test
node --test king/presentation.test.mjs king/choreo.test.mjs king/roster-art.test.mjs king/v01223.test.mjs tools/bot-audit-zero.test.mjs king/v01224.test.mjs king/v01225.test.mjs
node --test tools/balance-search/*.test.mjs tools/balance-search/{split,ranged18,ranged3,front-focus,growth26,streak19}/*.test.mjs
node docs/validation/v0.12.25/frontline/tip-check.mjs
python3 -B tools/balance-search/streak19/verify.py
node build.mjs
node tools/check-handoff.mjs
node tools/check-handoff.mjs --release
```

## 2026-12-22 KST · v0.12.25 · REQ-164~170

기준 `codex/demon-lord-v0.12.25` / `0d27730fdb2bd6cf757191907967627927b29344`. 결과 SHA 조회는 `git log -1 --diff-filter=A --format=%H -- tools/balance-search/passage28/plan.json`.

| 담당 | 작업 범위와 증거 |
|---|---|
| 총괄 개발·통합 | king의 ranged-advice와 frontline-note, tools/balance-search/passage28, 본 실험·관리 문서. [93조건과 별도 600쌍](validation/v0.12.25/passage28/METHOD.md), 혼합·유동 120쌍 |
| 초기 구간 연구 | [early](validation/v0.12.25/passage28/early/README.md)만 작성. 912경로와 동일 상태 1,530전. 2·6 및 4·4 변경 보류 |
| 성장·PC 검증 | [growth](validation/v0.12.25/passage28/growth/README.md), [pc](validation/v0.12.25/passage28/pc/README.md)만 작성. 기존 조건 성장 단독 비교 후 신규 개발 빌드 1600×900 Chromium 자동 조작 11건 통과. 좌표 40건, 이동 16회, 저장·복구·29R 승리와 30R 진입. 오류·경고 0건 |
| 독립 QA | 격리한 기준 코드와 [qa](validation/v0.12.25/passage28/qa/README.md)만 담당. 기준 300판 재현, 27표본 1,298전 확인, 6표 32,985셀과 보스 4,066전·632묶음 검산. 실제 게임 코드 변경은 총괄 2개 모듈만 확인 |

회귀 기본 199, 추가 26, 탐색 32(신규 4 포함) 통과. 기존 전열 선택 1,008건 및 이동 시퀀스 6개 통과. 단일 HTML 7,528,944바이트 SHA-256 `23f136eca5d5b86f3b2f6c2c92bb431b9a61e5ef8aa2654d65ca5f3614d84a57`. 활성 170건, 기존 미완료 28건으로 출시 검사 차단. 실제 사람의 체감과 60R 완주율의 안정적 개선은 미확정이다.

```bash
npm test
node --test king/presentation.test.mjs king/choreo.test.mjs king/roster-art.test.mjs king/v01223.test.mjs tools/bot-audit-zero.test.mjs king/v01224.test.mjs king/v01225.test.mjs
node --test tools/balance-search/*.test.mjs tools/balance-search/{split,ranged18,ranged3,front-focus,growth26,streak19,passage28}/*.test.mjs
node docs/validation/v0.12.25/frontline/tip-check.mjs
python3 -B tools/balance-search/passage28/verify.py
node build.mjs
node tools/check-handoff.mjs
node tools/check-handoff.mjs --release
```

## 2026-12-22 KST · v0.12.25 · REQ-171~177

기준 332cf00fdfdba723437b70358eeb1e544b5ec0f4. 보통 31~39R 선택과 40R 배치 검증. [재현 절차](validation/v0.12.25/growth40/README.md) · [독립 QA](validation/v0.12.25/growth40/qa/README.md) · [PC 17건](validation/v0.12.25/growth40/pc/README.md).

- 기존 600판 기준 28건 재현, 신규 1,200쌍, 별도 후속 1,800쌍, 혼합·유동 120쌍. 실제 도움말 경로로 31R 진입 73+89건 재실행, 581라운드 4,648개 위치 및 종료 결과 일치. 원본에서 보스 6,245전 대조. 실제 게임 전투 및 저장 코드 불변.
- 기본 199건, 추가 26건, 탐색 39건 통과. 기존 26~29R 모듈 범위는 유지하고 31R 4·4의 신규 위치 표시와 6·2 위치 미표시를 구분했다. 기존 전열 안내 1,008건 회귀와 새 0~100% 권능 표시 12,928회 독립 대조 통과.
- Chromium 156, 1280×720·1600×900, 3배속. 선택 56회, 드래그 16회, 전투 5회, 저장 복구·빠른 진행 및 수동 진행 확인. 표시 54건 넘침 0, 끔 2건 미표시, 페이지 예외·콘솔 오류·경고 0건. 39→40R 예고 90%·100% 일치. PC 카인전 3회 중 1승 2패를 원정 통계에 합산하지 않는다.
- 인간 플레이 체감 및 출시 검증 보류. 다음 회귀는 47~49R과 55R 진입 자원을 추적한다.

```bash
npm test
node --test king/presentation.test.mjs king/choreo.test.mjs king/roster-art.test.mjs king/v01223.test.mjs tools/bot-audit-zero.test.mjs king/v01224.test.mjs king/v01225.test.mjs
node --test tools/balance-search/*.test.mjs tools/balance-search/{split,ranged18,ranged3,front-focus,growth26,passage28,streak19,growth40}/*.test.mjs
node docs/validation/v0.12.25/frontline/tip-check.mjs
bash tools/balance-search/growth40/verify.sh
node build.mjs
node tools/check-handoff.mjs
```

## 2026-12-22 KST · v0.12.25 · PC 전략 선택과 입력 · REQ-178~182

기준 7d5cadce1c5af00c9ae1f0d9f37d67e6ee42ecd6. 총괄은 king/ui.mjs 및 [추가 표시 시험](validation/v0.12.25/pc-flow/pact-preview.json), PC 진행 담당은 [원정](validation/v0.12.25/pc-flow/play/README.md), 성장 담당은 [노드](validation/v0.12.25/pc-flow/nodes/README.md), 독립 QA는 [입력 및 보호 범위](validation/v0.12.25/pc-flow/qa/README.md)만 담당했다. 담당별 실측과 총괄 검산을 완료했다.

- Chromium 156 한국어 PC 자동 조작. 시드 1·3 노드 0개 보통 주사위 원정에서 권능을 같은 때 선택하도록 맞춘 뒤 각각 20R·40R까지 입력, 전투 60건, 새로고침 8건을 비교했다. 초기 3배속 스킵 직전 권능 선택이 달랐던 경로는 별도 보존했다.
- 별도 시험 마석 28개로 8개 노드를 화면에서 해금한 뒤 시드 3에서 40전과 저장 복구 5건을 검증했다. 일반 노드 조작은 3개 해상도에서 45회 초점 유지, 미해금 24개 대상 표시, 45개 저장 대조를 통과했다. 전체 해금 사본으로 PC 세 크기 및 터치 에뮬레이션 390×844·844×390에서 8계열씩 총 40개 표시와 저장 불변을 재확인했다. 모바일은 메뉴에서 ‘마석 · 노드’로 들어간다.
- 독립 입력 공통 41건 중 기준 17건에서 최종 41건 통과. Enter 반복·저장 24건 포함 최종 65건 통과. 복구 불일치 1회의 원인은 미확정이며, 시험 저장 주입을 최초 1회로 제한한 뒤 24건씩 3회 같은 결과를 확인했다. 실제 사람의 플레이, Windows 한글 입력기 실조작과 보통 60R 완주는 보류한다.
- 직전 REQ-171~177의 기본·추가·탐색 명령으로 199+26+39건 및 전열 도움말 1,008건 재검사 통과. 단일 HTML과 게임 소스 대조에서 UI만 변경됐다. [종합 검증과 재현 명령](validation/v0.12.25/pc-flow/README.md) 참조. 저장 증거 재검산은 저장소 루트에서 `bash tools/pc-flow/verify.sh`를 실행한다.

## 2026-12-22 KST · v0.12.25 · 전투 전 특화 재확인 · REQ-183~187

[검증 기록과 재현 명령](validation/v0.12.25/pc-deferral/README.md) · 기준 66bc9da7139ab747fcbf790d08ae850486c981ad. 총괄이 UI 코드와 전투 교본 해금 검사를 맡았다. 별도 담당자가 PC 원정 재생, 화면 검수, 독립 QA를 분담했다. 최종 HTML SHA-256은 7f3ccb001bd87e0ec3f069940054827e631759af6c9f59c7ffadd0d90d2b37e6이다.

- 보통 1·3과 쉬움 3 시드로 각 빌드 90전. 보통 13→1회, 쉬움 9→1회로 줄고 대조 원정은 0회 유지. 미루기 외 입력, 전투 상태·결과 90쌍, 저장 복구 12쌍 일치.
- 독립 검수 기준 2·수정 11건과 화면별 각 10건 통과. 새 병사·다음 단계, 수동 재진입·개별 복원, 필수 진화·관문, 이전 슬롯·재접속·새 원정을 대조했다. 중간 시험의 저장 주입은 첫 로드 1회로 제한해 다시 검증했다.
- 중요도 높음. 특화 안내 중 N키로 전투 교본을 구입하면 새 대상이 목록에서 누락되고 중간판에서 미표시 병사까지 보류됐다. 해금 직후 목록을 다시 계산하고 화면에 제시한 대상만 기록하도록 수정했다. 보통·쉬움 × 구입 당시 안내창 열림·닫힘 4종 모두 2명 표시와 보류 일치.
- 이전 PC 입력 33+8+24건과 기본 199·추가 26·탐색 39건, 전열 도움말 1,008개 선택 재검사 통과. 판별 명령은 직전 차수와 동일하며 이번 원본 재검산은 저장소 루트에서 `bash tools/pc-deferral/verify.sh`를 실행한다. 실제 사람의 체감·세로 터치 기기 가독성·보통 60R 완주 확인은 남아 있다.

## 2026-12-22 KST · v0.12.25 · 스킵·배속·권능 · REQ-188~193

기준 d2fb69a737363ea2765aec4f853b72f7b2c488ec. 단일 HTML SHA-256 9b84fe697ff140b767f063334e0fc7e3dc5a59e658767850d36813659f5daf8a. [종합 기록](validation/v0.12.25/pc-skip/README.md)과 각 폴더에 실행 순서, 시드, 원본 및 실패 후 재확인 내역을 보관했다. 저장소 루트에서 `bash tools/pc-skip/verify.sh`로 다시 빌드해 대조한다.

- 총괄 개발은 전투 UI, 31R 수동 배속 회귀, 5→6R 특화 보류와 권능창 복구의 결합 시험, 기존 자동 회귀 및 증거 대조를 담당했다. 31R 8건은 정산된 원정 상태가 같았다. 수동 1배가 2배로 되돌아가는 문제와 복구 후 일시정지 비활성을 재현 후 수정했다.
- PC 원정 담당은 초기화된 브라우저 프로필로 [3배속·보통 1·3 및 쉬움 3](validation/v0.12.25/pc-skip/play/README.md)을 실제 버튼과 키보드로 진행했다. 각 빌드 90전. 충전 100%인 28전 중 새 버튼 사용 27전(첫 위기 정지 9, 위기 없음 18), 쉬움 15R은 입력 전에 자연 정지 1전. 위기 10건 모두 시점·결정 일치. 별도 첫 프레임 조기 입력과 일반 마우스 입력은 본 비교에서 제외했다.
- 독립 QA는 [기준 8개 경로와 수정 17건](validation/v0.12.25/pc-skip/qa/README.md)을 검수했다. Enter 반복과 Space 오발 2종 해결, 대기 복구 5회·다시보기 8회·결과 복구 15회. 화면 검수 담당은 [6가지 크기](validation/v0.12.25/pc-skip/layout/README.md)에서 기준·최종 각 12건을 확인했다. 첫 개발 빌드의 낮은 버튼 대비와 자동 입력 대기 초과를 기록하고 최종판에서 재검증했다.
- 기본 199·추가 26·탐색 39건, 전열 도움말 1,008개 선택, 기존 입력 65건, 권능·전직·결과 UI 26건, king/hand-ui.test.mjs 및 king/grid110.test.mjs 통과. 전역 playwright-core가 설치된 실행 환경에서 ESM의 모듈 경로만 로컬로 연결해 원본 검사를 실행했다. 사람의 PC 플레이, 실제 휴대폰과 보통 60R UI 완주 확인은 남아 있다.

## 2026-12-22 KST · 노드와 조합 검증 · REQ-194~196

[88dcd3c 기준 실행 근거](validation/v0.12.25/node-growth/README.md). 보통 숙련 봇 6시드 × 3조합 × 4단계, 72판 3,100전. 0·2·4·8노드에서 완주 9·11·10·11판. 다크엘프4 사제4는 24판 중 3판만 3성 출전. 독립 검수 완료. 다음은 해당 조합의 서약별 생존과 특화 접근성 비교. 게임과 공개판 유지. 활성 196건 중 168건 검증, 기존 미완료 28건 유지.

## 2026-12-22 KST · 서약 8종 · REQ-197~199

[a5f13c8 기준 검증](validation/v0.12.25/pact-test/README.md). 보통 6시드 3조합 9조건 162판 7,133전과 조건 검사 16건. 독립 검수에서 기존 36쌍 일치. 원거리 4·4는 무명·혈통에서 20R 진입 4/6, 각 조건 특화 출전 1/6. 다음은 원거리 전열 유지와 특화 접근성 분석. 게임·수치·공개판 유지. 199건 중 검증 171건, 미완료 28건.

## 2026-12-22 KST · 원거리 성장 경로 REQ-200~202

a915c61 기준 [봇 162판 검증](validation/v0.12.25/range-path/README.md). 기존·다크엘프 집중·사제 집중 순으로 54판씩 특화 9·36·36, 20R 진입 18·0·0. 현행 유지. 다음 후보는 전열 강화 우선 후 선택적 집중.

## 2026-12-22 KST · 전열 우선 REQ-203~204

544be2a [봇 432판 및 재현 명령](validation/v0.12.25/front-path/README.md). 전열 후 사제의 25R 진입 개선이 별도 확인군에서 재현되지 않아 현행 유지. 다음은 18R 승패 비교.

## 2026-12-22 KST · 출시 전 검사 REQ-05·06·205·206

7887f90 [실행 기록](validation/v0.12.25/release-check/README.md). npm test 199 통과, 전투 표시 두 항목 검증. 18R 승리 11건 모두 귀환 역전. 출시 차단 26건 유지. 다음은 미검증 구현과 PC 안정성 검사.

## 2026-12-22 KST · 구현 재검수와 PC 최종 전투 REQ-207·208

bb50b72 [검사 결과와 재현 명령](validation/v0.12.25/pc-release/README.md). 구현 대기 8건 중 7건 검증, 16 조합 편차 보류. 60R 재접속과 결과 확인. 다음은 PC 연속 조작 및 Windows 패키지 준비. 공개판 유지.

## 2026-12-22 KST · PC 연속 진행 및 저장 보호 REQ-209~212

개발판 7e7331e 기준 [PC 검증](validation/v0.12.25/pc-route/README.md). 시드 110 신규 보통 1~60R UI 완주, 재접속 7회 일치. 손상 데이터 원문 보관과 저장 실패 보호, 중앙 체력바·피해 수치 간격 보완. 최종판 SHA256 0a0e48fde5a12f8e2592d99604b2d1231afd37721e255e6696b721421ce81f20. npm test 199건, 저장 관련 별도 10건 통과. 연속 원정은 수정 전 빌드, 수정 후 저장·클리어·재시작·화면 표본은 별도 검사. 1배속 이동 중 숫자와 바 교차 2건 남음. 다음은 Windows PC 패키지 실행 및 저장 경로 검증과 사람 평가다. 공개판 유지.

## 2026-12-22 KST · 체력바 및 Windows REQ-213~215

3319728 기준 [검증](validation/v0.12.25/health/README.md). 12조건 1,913프레임에서 교차 0건. Windows ZIP 생성 및 오프라인 Chromium 저장 검사 완료. 다음은 실제 Windows에서 Play.cmd 시작·업데이트·저장 확인. 공개판 유지.

## 2026-12-22 KST · Windows 실행기 REQ-215~218

8a7ffa4 → 44261e9 → 3542557 → 47ed0c0. [Windows 검사](validation/v0.12.25/windows/README.md). Play.cmd 해시 명령 오류 수정, 활성 프로필과 동시 설치 보호. Windows 신규 설치·교체·Edge 저장 복구 확인. 사람 PC 체감 검증은 REQ-90 유지. 다음은 캐릭터·전투 상황 식별성과 연출 검수. 공개 배포 없음.

## 2026-12-22 KST · REQ-219~220 전투 연출

2f23be7 기준 v0.12.25 개발판. 보호막 흡수·실피해·회복 표시 분리 및 보스 예고 우선 유지. [자동 검증 기록](validation/v0.12.25/impact/README.md) 304건 일치. 다음은 18R 고배속 선택창 조작과 전투 식별성 체감 확인. 공개판 및 전투 수치 유지.

## 2026-12-22 KST · REQ-221~222 공격 반동과 치명타

e28ed4c 기준 v0.12.25 개발판 R4. 본체 반동과 금색 치명 효과, 위기 회복 제외. [독립 Chromium 검증](validation/v0.12.25/critical/README.md) 571프레임 피해 140건·치명 강조 6건 일치. Windows 실기와 별도 캔버스 경로 체감 미확인. 다음은 적 처치·사망 연출. 공개 배포 없음.

## 2026-12-22 KST · REQ-223~225 적 퇴장 연출

86936ae 기준 개발판 R5.1. 실제 적 사망 8틱 동안 기울기와 잔불 표시. [독립 검증](validation/v0.12.25/fall/README.md) 재검사 18/18건, 초기 3배속 일부 미관측. 180ms 지연으로 퇴장 구간 건너뛰기 재현 후 잔불 보완 6→8건. 다음은 직업별 스킬 식별성. 전투 판정·공개판 유지.

## 2026-12-22 KST · REQ-226~227 직업별 스킬 준비 표시

96fc8da 기준 v0.12.25 개발판 R6. 기존 각성 색을 사용한 6계열 준비 문양, 혼합 직업은 치유·마법·방어 기술 구분. [독립 검증](validation/v0.12.25/cast/README.md) 191건 이벤트 일치, 병렬 검사 183건 화면 관측. 보스·수치·공개판 유지. 다음은 보스 등장과 승리 연출.

## 2026-12-22 KST · REQ-228~230 보스 등장과 승리

3573fbe 기준 개발판 R7. 보스 대화에서 등장과 이름 강조, 최초 보스전 승리 정산에 왕관 표시. [독립 Chromium 7조건 비교](validation/v0.12.25/crown/README.md) 기록 해시 일치. Windows 실기 미확인. 보스 수치·공개판 유지. 다음은 타격음과 화면 동기화.

## 2026-12-22 KST · REQ-231~232 타격음 동기화

86ebf72 기준 개발판 R8. 발사·명중 재생 간격 분리, 실제 전투 기록을 기준으로 일반·강타·치명·보호막 구분. [독립 Chromium 검증](validation/v0.12.25/contact/README.md) 6조건 104건 일치. 물리 출력 지연과 Windows 실기 미확인. 전투 수치·공개판 유지. 다음은 전투 연출 종합 검수 및 최적화.

## 2026-12-22 KST · REQ-233~234 전투 표시 최적화

765b134 기준 v0.12.25 개발판 R9. 보스 체력바 재사용, 시계·상태 아이콘 중복 갱신 감소. [브라우저 측정 및 검수](validation/v0.12.25/performance/README.md) 311표본 일치. 10R 1배속은 변동이 있어 Windows 실기 검수 필요. 보스 수치·저장 형식·공개판 유지. 다음은 캐릭터 외형과 동작 점검.

## 2026-12-22 KST · REQ-236~237 캐릭터 동작

26cb405 기준 개발판 R10. 궁수 발사 순간 시위 이완, 사제 팔 동작, 데몬 자세와 무기 여백 수정. [독립 검증](validation/v0.12.25/pose/README.md) 활 전환 34건 일치. 원본 에셋·판정·공개판 유지. Windows 실기와 전 직업 검수 미확인. REQ-235 유지. 다음은 성장 콘텐츠·조합 다양성 검증.
