# 실시간 전투 기록 삭제 — 전장 크기 실측
2026-12-22 KST · 기준 ba91233 · 개발 v0.12.23
- 왼쪽 실시간 피해/회복/보호막 표 및 실시간 집계 DOM 코드 삭제. 전투 시 왼쪽 열 자체 제거, 전장 전체 폭 확보. 과거 전투 결과 패널, 결과 통계·리플레이, 준비 주사위 및 유물 슬롯, 단위 정보 요청형 팝업, 숫자·피격/손 효과는 유지.
- 세로 전투 전용 논리 좌표 760×900, 가로 1144×450, PC 1600×714. 시작 시 논리 좌표 고정 후 뷰포트 변화는 줌만 변경해 애니메이션 좌표 일관성을 유지; 회전하면 해당 원정의 종횡비를 유지하므로 처음부터 가로로 시작한 크기와 다를 수 있음. 실제 모바일 에뮬레이션에서 overflow로 innerWidth가 975로 커지면서 phone 모드가 풀리는 기존 현상 발견 → documentElement.clientWidth/clientHeight 사용으로 해결.
- 과거 기준의 모바일 비교는 터치 브라우저 뷰포트(페이지 확대 문제를 피하기 위해 isMobile:false); 후보는 실제 isMobile:true, hasTouch:true. 동일 픽셀 뷰포트. 각 후보 좌표·레이아웃 산출과 실제 screenshot 촬영.
| 뷰포트 | 이전 전장 px | 후보 전장 px | 면적 증가 |
|---|---:|---:|---:|
| PC 1600×900 | 1144×714 | 1600×714 | +39.86% |
| 세로 390×844 | 390×243.41 | 390×461.83 | +89.74% |
| 가로 844×390 | 523.27×326.58 | 813.50×320.00 | +52.29% |
- 후보 3뷰포트 모두 실시간 행/헤더 0개, 왼쪽 display:none, 전장 뷰포트 내, 콘솔/페이지 에러 0, 실제 엔진으로 계산한 1R 승패 및 모든 저장 가능한 전투 stats 일치, PC 결과 상세·다시보기·중복 정산 없음. 가로→세로→가로 중 논리 크기 유지 및 화면 내 표시. 별도 8인 실제 영입 fixture 세로 바 321.64×45.14, 8개 버튼 모두 전장 안, 에러 0.
- v0.12.23 기존 실제 브라우저 회귀: 피해/회복 float **41/41 가시 및 숫자-only**, 후열 추격, 실제 파멸 효과, 저장 마이그레이션, console/pageerror 0 모두 PASS. 원래 209개 현 CI 테스트 목록 성공(1ddc553 UI 1차), 최종 모바일 보완 후 추가 presentation/choreo/roster-art/v01223 테스트 및 정책 검증 별도 실행.
- 독립 검수: UI DOM, 원형 PC+모바일 스케일, 실제 렌더 에러, 첫 버튼/노드 정책, 회전 문제 확인; 760×900 세로 최종 확대는 추가 로컬 실제 브라우저 실측 확인. 옛 selection 테스트의 삭제된 data-cast 클릭 대상을 전장 병사로 교체; 역사 전체 테스트 실행이 아닌 최신 실제 테스트의 회귀 검증.
- [레이아웃 실측 JSON](layout.json), [기존 회귀 실제 출력](playwright-regression.json), [8인 세로 실측](portrait-eight.json).
- 재현: `node build.mjs`; `CHROME=<Chromium> BASELINE=<기준 빌드> SHOTS=<출력 경로> node tools/combat-layout-playwright.mjs` (BASELINE 선택). `CHROME=<Chromium> SHOTS=<출력 경로> node tools/combat-layout-eight.mjs`. 기존 브라우저 회귀 `CHROME=<Chromium> SHOTS=<경로> node king/v01223-playwright.mjs`. 실제 캡처는 후속 Development guard의 qa-artifact/combat-layout에 생성.

최종 개발 소스 0c0b4f42ab326a10829219151dd1dc32a6e8fc97의 실제 GitHub CI [50853641332](https://github.com/Lozii256/demon-lord/actions/runs/50853641332)에서 전체 guard 및 브라우저 테스트 모두 PASS. [실제 캡처 PNG 및 JSON](https://github.com/Lozii256/demon-lord/actions/runs/50853641332/artifacts/17460961101).
