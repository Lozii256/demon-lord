# Demon Lord 개발 지침

## 빌드와 실행

Node.js 24와 npm을 사용한다. 저장소 루트에서 다음 명령을 실행한다.

```sh
npm ci
npm run build
```

브라우저에서 `king/play.html`을 연다. 번들에는 JS, CSS, 이미지, OGG가 들어간다. `king/index.html`은 빌드용 템플릿이다. 생성한 HTML은 버전 관리에서 제외한다. 실행 중 서버 연결이나 API 키가 필요하지 않다.

`npm run build:lab`은 개발용 `king/lab.html`을 만든다. 직업, 성급, 상대를 골라 전투를 재생할 수 있다. 이 빌드는 일반 원정 저장소를 읽거나 쓰지 않는다.

## 코드 안내

| 작업 | 먼저 볼 파일 |
|---|---|
| 진입점과 조작 | [index.html](../king/index.html), [ui.mjs](../king/ui.mjs), [style.css](../king/style.css) |
| 원정 상태와 저장 | [run.mjs](../king/run.mjs), [march.mjs](../king/march.mjs), [ui.mjs](../king/ui.mjs) |
| 소환·성장·추천 | [gate.mjs](../king/gate.mjs), [imprint.mjs](../king/imprint.mjs), [opportunities.mjs](../king/opportunities.mjs), [mastery.mjs](../king/mastery.mjs) |
| 병종과 기술 | [roster.mjs](../king/roster.mjs), [skills.mjs](../king/skills.mjs), [tactics.mjs](../king/tactics.mjs) |
| 전투 계산과 재생 | [battle.mjs](../battle.mjs), [combat-view.mjs](../king/combat-view.mjs), [motion.mjs](../king/motion.mjs) |
| 난수와 공통 상태 | [game.mjs](../game.mjs), [campaign.mjs](../campaign.mjs), [legion.mjs](../legion.mjs), [necro.mjs](../necro.mjs) |
| 자동 검증 | [simulate.mjs](../king/simulate.mjs), [audit89.mjs](../king/audit89.mjs), [browser.mjs](../king/browser.mjs) |

공통 엔진 모듈에는 다른 시기에 사용하던 기본값도 있다. 현재 원정 진입점은 `king/run.mjs`의 `fresh`다. 실제 설정은 호출하는 경로를 따라 확인한다. 예를 들어 보상은 `rewardMP`, 강화는 `trainingGain`, 교체는 `transfer`와 `swapPreview`를 기준으로 한다.

## 검증 절차

```sh
npm test
npm run test:browser
npm run test:lab
```

브라우저 시험은 Playwright Core가 설치된 Chrome 또는 Chromium을 실행한다. Linux 기본 경로는 `/usr/bin/chromium`이다. 다른 위치라면 실행 전에 `CHROME`에 브라우저 실행 파일의 절대 경로를 지정한다. 예를 들어 macOS의 기본 Chrome 경로는 다음과 같다.

```sh
export CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
```

유닛·회귀 시험은 상태 전이, 전투 판정, 저장, 재료 중복 소모와 취소를 검증한다. 브라우저 시험은 빌드한 HTML을 읽어 별도 브라우저 컨텍스트에서 실행한다. 개인 브라우저 기록을 가져오지 않는다. 일반 저장 키는 `demon-lord-095`다.

### 동일 시드 재현

```sh
npm run simulate -- 10 even 7001 6 normal
node king/audit89.mjs king 0 1 1
```

첫 명령은 시행 횟수, 정책, 시작 시드, 시작 출전 칸, 난이도를 받는다. 두 번째 명령은 게임 모듈 경로, 작업 번호, 총 작업 수, 정책별 시드 개수를 받는다. 시드 한 개에 난이도 3종과 정책 3종을 곱해 9개 JSON 행이 나온다. 마지막 인자를 100으로 바꾸면 현 버전 900회를 재현한다.

브라우저에서 보통 20R까지 버튼 조작을 재현하려면 빌드 후 다음 명령을 쓴다. POSIX 셸 기준이다.

```sh
cd king
ONLY_MODE=normal TRAINING=1 CLICKS=1 STOP_AFTER=20 node browser.mjs play.html even 7002 7002 7002
```

[검증 보고서](VALIDATION.md)의 버전 비교표는 과거 실험 결과다. 이 저장소에는 현 버전 소스만 있다. `summarize89.py`로 네 비교군 전체를 다시 집계하려면 별도의 기존 버전 및 실험군 실행 기록이 필요하다.

## 변경 시 유의점

- 동일 시드와 동일한 행동에서 결과가 재현되는지 확인한다. 소환과 전투 난수의 사용 순서를 검토한다.
- 강화와 교체 미리보기는 확정과 같은 계산을 사용한다. 취소·새로고침·재시도에서 중복 지급 여부를 검사한다.
- 전투 기록 재생과 생략의 승패 및 개별 기여가 일치해야 한다. 기획 변경과 판정 오류 수정은 구분해 기록한다.
- 검증 데이터에는 시드, 모드, 노드 조건 및 정책을 남긴다. 실사용자의 저장 기록, 인증 정보, 로컬 설정은 커밋하지 않는다.

브라우저 시험 중 `king/instant92.test.mjs`는 기본 즉시 강화, 각인 선택, 카드 보호와 특화 안내를 검증한다. 이전 확인창 회귀 시험은 `instant: false`로 비교 모드를 사용한다.
