# Demon Lord (Working Title)

**v0.9.3 테스트 빌드 · PC 브라우저용 판타지 오토배틀러**

[기존 공개판 v0.8.9](https://lozii256.github.io/last-shelter-play/soulbound/v0.8.9/) · [v0.8.8과 비교](https://lozii256.github.io/last-shelter-play/soulbound/v0.8.8/)

착한 마왕이 되어 인간 왕국의 토벌대를 막는다. 마력으로 소환한 병사를 영입할지, 한 장 남겨 둘지, 기존 군단을 강화할지 결정한다. 동족과 각인의 조합, 전열과 후열의 배치, 3성 이후의 특화가 자동 전투에 영향을 준다.

6웨이브부터 일부 일반전에 다섯 종류의 테마 부대가 등장한다. 웨이브 아래의 위협 표시를 누르면 적군 정보에서 실제 병종과 대응법을 볼 수 있다.

일반·고급 소환에서 아군을 클릭하면 조건에 따라 즉시 강화한다. 기존 각인은 유지한다. 전수하려면 먼저 **각인 비교 · 전수**를 선택한다. 전투 전에 미사용 특화를 확인할 수 있다. [이전 판의 보상과 성장 규칙](docs/PACING91.md)은 유지하며 저장은 버전별로 분리했다.

## 로컬 실행

Node.js 24와 npm을 설치하고 저장소 루트에서 실행한다.

```sh
npm ci
npm run build
```

생성된 `king/play.html`을 PC용 Chrome 또는 Edge에서 연다. 이미지와 음악을 포함한 단일 파일로 실행되며 서버나 계정이 필요 없다.

## 테스트

| 명령 | 확인하는 내용 |
|---|---|
| `npm test` | 전투, 성장, 각인, 교체, 보관, 저장과 원정 규칙 |
| `npm run test:browser` | 실제 빌드의 버튼, 드래그, 미리보기, 저장 복구, 소리와 화면 배치 |
| `npm run test:lab` | 개발용 직업별 전투 시험과 보스 선택 |
| `npm run simulate -- 10 even 7001 6 normal` | 보통 난이도 10회 시뮬레이션 |

브라우저 테스트에는 로컬 Chromium 또는 Chrome이 필요하다. 기본 경로가 `/usr/bin/chromium`이 아니면 [개발 지침](docs/DEVELOPMENT.md)에서 실행 경로를 설정한다.

## 문서와 소스

- [현재 기획서](docs/GAME_DESIGN.md)에서 원정, 병종, 소환 확률, 성장, 전투와 보상을 확인할 수 있다.
- [개발 지침](docs/DEVELOPMENT.md)에 소스 구조, 실행 절차와 시드 재현 방법을 정리했다.
- [v0.8.9 검증 보고서](docs/VALIDATION.md)에는 배율 선택 근거와 정책별·난이도별 결과가 있다.
- [에셋과 의존성](docs/ASSETS.md)에는 실행에 필요한 리소스의 출처와 사용 범위를 기록했다.
- 주요 코드로는 [게임 화면](king/ui.mjs), [원정과 성장](king/run.mjs), [소환](king/gate.mjs), [병종](king/roster.mjs), [전투](battle.mjs)가 있다.

공개 열람용 저장소다. 게임 코드와 에셋에 별도 오픈소스 라이선스를 부여하지 않았다.
