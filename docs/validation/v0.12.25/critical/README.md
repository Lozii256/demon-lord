# v0.12.25 R4 · 2026-12-22 KST

기준 e28ed4c26fb9e7e41534be2e59d82456a0c3deef. 전투 기록의 양수 피해만 본체에 반동을 주고 치명 피해는 기존 별을 금색으로 구분한다. 위기 회복의 critical 값은 제외한다. 전투와 저장 규칙은 그대로다.

- checked.jsonl 독립 Chromium 5회 571프레임. 시드 93002, four12, 3R 1·3배속 각 스파크 3건. 관측한 피해 140·치명 표시 6건 시점과 대상 일치. IMG 반동 최대 2px 및 4px. 14R 위기 회복 오인 없음. 효과 끄기 및 모션 감소에서 새 효과 없음. 승패·시간 일치, 오류 및 잔여 0.
- layout.jsonl 2·18·20R 두 화면 폭과 두 배속 12조건 2557프레임. 체력바·숫자 겹침 0. 버튼 가림 920 표본은 별도 수치로 조작 통과 판정에 사용하지 않았다.
- update.json 오프라인 R3 → R4 2R 저장 해시 동일. package.txt 해시 참조. Windows 실기, 사람 체감, 별도 fighterMotion 캔버스 경로 미확인.
- regression.txt npm test 199 통과. unit.txt 연출 관련 13 통과.

CHROME에 Chromium 실행 경로를 지정하고 저장소에서 재현한다.

```sh
node build.mjs
node --test king/{impact,choreo,health-layout}.test.mjs
node tools/critical/verify.cjs dist/*.html > /tmp/r4.jsonl
python3 tools/critical/check.py /tmp/r4.jsonl
node tools/health/qa.cjs dist/*.html
```
