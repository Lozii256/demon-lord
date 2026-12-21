# Demon Lord v0.12.25 개발 폴더

Node.js 24에서 확인했습니다. 단일 파일 빌드는 별도 패키지가 필요 없습니다. 브라우저 검증에는 npm ci와 Chromium이 필요합니다. 이 파일이 있는 폴더에서 실행합니다.

- `npm test` 및 `node --test king/presentation.test.mjs king/choreo.test.mjs king/roster-art.test.mjs king/v01223.test.mjs king/v01224.test.mjs king/v01225.test.mjs tools/bot-audit-zero.test.mjs` 를 실행합니다. 과거 브라우저 테스트의 별도 빌드 요구 사항은 package.json과 TEST_PLAN.md 참조.
- `CHROME=/path/to/chromium node king/v01223-playwright.mjs` 로 실제 빌드의 스크린샷, 좌표, 콘솔, 저장 재접속을 검증합니다.
- `node build.mjs` 로 단일 실행 파일 `dist/Demon-Lord-v0.12.25.html` 을 만듭니다. 해당 HTML은 더블클릭으로 실행할 수 있습니다.
- 여러 파일로 개발할 때는 이 폴더 전체를 로컬 정적 웹 서버에 올리고 `/king/index.html` 로 엽니다. ES 모듈을 사용하므로 개발용 진입 파일에는 HTTP가 필요합니다. .mjs 파일은 JavaScript MIME 형식으로 제공합니다.
- 소스 ZIP에는 PNG가 이미 분리되어 있습니다. GitHub에서 받은 코드에 PNG가 내장된 경우 `node tools/unpack.mjs` 를 한 번 실행하면 같은 구조가 됩니다. 기존 그림이 다르면 덮어쓰지 않습니다.
- `node tools/export-art.mjs` 는 코드에서 그린 적, 신화 병사, 아이콘과 유물 이미지를 dist/generated-art에 추출합니다.
- `node tools/export-sounds.cjs` 는 합성 효과음 72종을 dist/sfx에 WAV로 출력합니다. 브라우저 재생에서는 무작위 성분과 타이밍에 따라 소리가 달라질 수 있습니다.

## 파일 안내

- king/index.html, king/style.css, king/ui.mjs 에서 화면, 조작과 저장을 처리합니다.
- king/dice.mjs, king/dice-grid.mjs, king/dice-relics.mjs 에 주사위 결과, 연출과 유물 규칙이 있습니다.
- battle.mjs와 king/run.mjs에서 판정과 원정 진행을, king/motion.mjs와 king/combat-view.mjs에서 전투 장면과 재생을 처리합니다.
- king/art 안의 act*, rest*, portraits 그림을 같은 크기와 투명 배경으로 교체한 다음 다시 빌드하세요. 사제는 act2를 두 자세에 함께 사용합니다. king/pixels.mjs, king/puppet.mjs, king/procedural-motion.mjs와 king/choreo.mjs가 실제 움직임을 만듭니다.
- king/music의 OGG 세 곡은 원본 배경음악입니다. 효과음 원본은 king/sound.mjs와 king/dice-grid.mjs의 합성 코드입니다. 내보낸 WAV는 게임이 직접 참조하지 않습니다.
- king/relic-art.mjs에는 유물 SVG 31종의 원본이 있습니다. 기타 생성형 그래픽은 king/icons.mjs, king/heraldry.mjs 등에서 관리합니다. 별도 이미지와 사운드 ZIP에 원본 시트와 변환본, 유닛별 그림 대응표도 담았습니다.

이 폴더는 웹 게임 개발용입니다. Steam SDK, 데스크톱 실행기와 설치 파일은 포함하지 않습니다.

## v0.12.25 공격 전직 조정

- 주사위 모드 아군 공격형 사제의 가해 피해에 ×0.34를 적용하고 공격형 데몬의 기본 공격력에 ×0.90을 적용합니다.
- 기본형, 치유형, 방어형, 신화, 기존 보스와 마왕의 손의 계수는 유지합니다.
- 개발 후보의 조건과 검증 내역은 docs/BALANCE.md와 docs/TEST_PLAN.md를 참조하세요.
