# v0.12.25 R7 · 보스 등장 및 승리 · 2026-12-22 KST

기준 3573fbef26a718629ff88ccbb7aa03f30ae641dd. 기존 보스 대화와 정산창을 사용한다. 등장 시 550ms 안에 감속하는 동작과 이름·체력바 강조를 적용했다. 새로 정산한 보스전 승리만 왕관과 제목 효과를 표시한다. 연출을 위한 대기 시간은 추가하지 않았다.

- 독립 Chromium 검증 base.jsonl(R6) 및 final.jsonl(R7). 시드 93002 four12, 각 7회. 10R 대화 세 단계 1배속, 대화 건너뛰기 3배속, 즉시 전투 스킵, 효과 끄기, 모션 감소, 아군 한 명만 남긴 패배 시험 복제본, 3R 일반전. 이전 빌드와 승패·시간·목숨·금화·행동력·전투 기록 해시 일치.
- 10R 승리 8.75초. 결과 탭, 다시보기, 새로고침에서 강조 반복 없음. 다시보기 전후 저장 상태 동일. 1280×720 및 1600×900 대화·정산 버튼 중앙 입력 검사 및 화면 확인. 콘솔 오류 0. capture.jsonl은 별도 10R 스킵 검사.
- regression.txt 전체 199개, unit.txt 관련 18개 통과. update.json 오프라인 Chromium 2R 저장 해시 유지. package.txt 파일 해시 참고. Windows 실기, 사람 체감 및 모든 지역 보스 개별 플레이는 미확인.

CHROME에 Chromium 실행 파일을 지정하고 저장소 루트에서 실행한다.

```sh
node build.mjs
node tools/crown/verify.cjs dist/*.html > /tmp/crown.jsonl
python3 tools/crown/check.py docs/validation/v0.12.25/crown/base.jsonl /tmp/crown.jsonl
node --test king/{cast-glyph,impact,choreo,health-layout}.test.mjs
```
