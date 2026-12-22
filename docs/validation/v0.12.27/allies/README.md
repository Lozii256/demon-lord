# v0.12.27 아군 도트 적용 · REQ-267~269

2026-12-22 KST · 기준 c725549. 5종족 × 4등급 × 7직업 140종과 신화 3종을 48×48 전투 렌더러로 통일했다. 전직별 무기·장비, 등급별 견갑·깃·보석과 전설 전용 복장을 구분한다. 신화는 1~3성으로 구분한다. 기존 이미지 시트와 식별자는 보존하고 화면에서는 기존 적군과 같은 포즈 렌더러를 사용한다. Node에서 DOM 없이 실행하는 기존 에셋 검사는 구형 시트를 확인하므로 신규 픽셀 검증은 Chromium에서 별도 실행했다.

- all-art.json. 일반~전설 140종과 경로 2종씩을 렌더링한 합성 조합 420개에 신화 9개를 더한 429개 식별자. 모든 조합이 실제 획득 대상이라는 의미는 아니다. 각 9포즈 3,861개 크기·내용 확인, 대기와 공격 각각 429개 고유 이미지. 적군 21종×9포즈 기준 HTML과 바이트 동일.
- art-ui.json. PC 1600×900 시드 9에서 4인 시작, 소환 및 영입, 5인 전투와 실제 공격 프레임, 1R 종료 확인. 도감 전체 확인에만 임시 발견 기록을 사용했다. 149칸 모두 48×48, 페이지 오류 0.
- layout.json, portrait-eight.json. PC·모바일 세로·가로 및 8인 배치 회귀. upgrade.json은 이전 HTML에서 진행한 원정을 동일 오프라인 프로필로 복원한 결과다. 단위 232, 회귀 26 통과.
- Windows 개발용 ZIP 내장 HTML과 실행기 해시 대조 및 압축 검사 성공. 이 빌드의 Windows 실기 실행은 미확인. HTML SHA256 1ab3344d0fd792e269676daf5a6b062136b9edc864a1d7168c4dfcef558f582e.
- 공개 배포 없음. 편성 제한과 재도전은 별도 과제다.

기준 HTML은 c725549에서 node build.mjs로 생성한다. CHROME과 BASE_HTML을 지정하고 개발판에서 실행한다.

```sh
node build.mjs
node tools/qa27/all-art.cjs dist/*.html "$BASE_HTML" out
node tools/qa27/art-ui.cjs dist/*.html out/ui
node tools/windows/progress.cjs "$BASE_HTML" dist/*.html
```
