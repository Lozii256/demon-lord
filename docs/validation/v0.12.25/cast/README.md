# v0.12.25 R6 · 스킬 준비 문양 검증 · 2026-12-22 KST

기준 96fc8da94efca7e099fea4ac9fde9d27939638db. 아군의 기존 시전 준비 원을 6계열 문양으로 구분한다. 각성 팔레트를 공유하며 치유, 방어, 마법 기술 일부는 계열보다 기술을 우선한다. 준비 구간이 없는 즉발기, 보스와 소환물은 기존 경로를 유지한다. 발동·피해·속도 규칙은 변경하지 않았다.

- 독립 Chromium 검수. before.jsonl 대 final.jsonl 시드 93002, 3R 원 편성과 14R 복제본에서 6계열로 구성한 시험 편성. 효과 제한 포함 5회 1078프레임. 생성 191건의 시전자·발동 틱·기술·계열 대조. 화면 관측 183건. 승패·시간·목숨·정산 수 동일. 효과 끄기와 모션 감소에서 새 표시 0. 입력 가로채기 및 종료 잔여 0.
- 14R 1배속 90/90, 병렬 3배속 82/90 관측. solo.jsonl 3배속 단독 재검사 257프레임 90/90. 부하가 높으면 짧은 준비 문양이 관측되지 않을 수 있다. 이때 뒤늦은 시전 예고를 추가하지 않았다.
- unit.txt 18, regression.txt 199 통과. update.json 오프라인 Chromium R5.1 → R6 저장 해시 유지. package.txt 빌드 해시. Windows 실기 및 사람 체감 미확인.

CHROME 환경 변수에 Chromium 경로를 지정한 뒤 저장소 루트에서 실행한다.

```sh
node build.mjs
node tools/cast/verify.cjs dist/*.html > /tmp/cast.jsonl
python3 tools/cast/check.py /tmp/cast.jsonl docs/validation/v0.12.25/cast/before.jsonl
node tools/cast/verify.cjs dist/*.html --solo
node tools/cast/verify.cjs dist/*.html --extra
node tools/cast/preview.cjs /tmp/skills.png
```
추가 검증 confirmed.jsonl 7·10R 원 편성 1배속 986프레임 57/57건. 응급·집중 치유, 황혼 구체·마력탄 계열 전환 확인.
