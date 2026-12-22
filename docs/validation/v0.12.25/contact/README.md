# 타격음 동기화 · v0.12.25 R8 · 2026-12-22 KST

기준 86ebf7231e478ebdf05b90638d584ec82fdbb616. 게임 판정과 음량 설정은 유지한다. 이전에는 발사와 명중이 75ms 제한을 공유했고 근접 공격 동작 및 치명타 숫자가 별도로 타격음을 요청했다. 이제 재생 프레임의 양수 피해와 보호막 흡수로 한 번만 결정한다. 치명, 강타, 일반, 보호막 순으로 선택한다. 출혈·화상·중독 및 위기 회복은 제외한다. 75ms 내 일반음은 합치고 치명음은 일반음에 막히지 않는다. 지연된 소리를 예약하지 않는다.

## 실행 증거

- base.jsonl R7과 final.jsonl R8. 독립 Chromium 6조건씩, 시드 93002 four12. 3R 1·3배속, 11R 보호막, 350ms 정지 및 재개, 즉시 스킵, 음소거, 시각 효과 끄기 포함. 승패·시간·목숨·자원·전투 기록 해시 동일. 오류 없음.
- 실제 Web Audio OscillatorNode.start 104건을 재생 구간과 대조했다. 일반 76, 강타 18, 치명 9, 보호막 1건. 표시 시계 반올림 허용 범위 ±1틱(50ms). 재생한 소리 기준이며 모든 피해에 소리를 내지는 않는다. 정지 중 신규 타격음 없음. 음소거 및 즉시 스킵 0건, 시각 효과 끄기 20건.
- render.jsonl 실제 믹서의 48kHz 오프라인 파형을 검사했다. 최초 검사에서 오프라인 렌더러가 음원 예약 전에 재개되는 문제가 있어 테스트에서만 그래프 구성 후 시작하도록 수정했다. 비교 WAV는 네 음을 0.5초 간격으로 넣고 전체에 동일한 증폭을 적용했다. Windows 실제 청취, 스피커 출력 지연은 미확인.
- regression.txt 199개, unit.txt 관련 19개 통과. update.json 이전 빌드 2R 오프라인 저장 해시 유지. package.txt 빌드 해시 참조.

CHROME 환경 변수에 Chromium 경로를 지정한다.

```sh
node build.mjs
node --test king/{contact-sound,impact,choreo,cast-glyph}.test.mjs
node tools/contact/verify.cjs dist/*.html > /tmp/contact.jsonl
python3 tools/contact/check.py docs/validation/v0.12.25/contact/base.jsonl /tmp/contact.jsonl
node tools/contact/render.cjs /tmp/preview.wav
```
