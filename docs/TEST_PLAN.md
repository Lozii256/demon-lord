# 완료 전 검증 계획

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
