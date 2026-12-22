# 캐릭터 전투 동작 · v0.12.25 R10 · 2026-12-22 KST

기준 26cb405e6dabf7bf9fb3466b959f0e61617b6fd0. 아군 캔버스에서 기존 그림과 발 위치를 유지한다. 활은 발사 전까지 장력을 유지하고 발사 후 손이 가라앉는다. 사제 기본형의 시전 팔 각도와 데몬의 무게 중심을 조정했다. 공격 자세 그림의 배율에 따라 칼 궤적까지 커지던 문제를 분리하고 오른쪽 여백을 확보했다.

- 독립 Chromium base.jsonl 및 complete.jsonl. 시드 93002 four12 3R, 1배속 정지·재개, 3배속, 모션 감소, 스킵. 최종 619프레임. 아군 8명 표시, 완전 당김→발사 18+16건 모두 발사 시점과 일치(시계 반올림 ±1틱). 정지 350ms 중 추가 그리기 없음. 모션 감소 최대 장력 0.4. 오류·잔여 캔버스 없음. 승리 6.1초 및 정산 기록 해시 유지.
- edge-r9.jsonl 및 edge-r10.jsonl. 3R 데몬 4·8번의 우측 경계에 불투명도 25/255 초과 픽셀이 닿은 횟수 64/748→0/712. 경계 접촉은 잘림 가능성의 지표다. 모든 캐릭터와 모든 방향을 검증한 것은 아니다.
- layout.jsonl 2R 1·3배속 1280×720 및 1600×900, 695프레임 체력바·숫자 겹침과 버튼 가림 0. regression.txt 199개 및 unit.txt 관련 24개 통과. update.json R9에서 R10 오프라인 2R 저장 상태 해시 유지. package.txt 빌드 해시. Windows 실기 및 사람 평가는 미확인. 미리보기는 게임 렌더러에 고정 자세를 입력한 확대 예시다.

CHROME 환경 변수에 Chromium 경로를 지정한다.

```sh
node build.mjs
node tools/pose/verify.cjs dist/*.html > /tmp/pose.jsonl
python3 tools/pose/check.py docs/validation/v0.12.25/pose/base.jsonl /tmp/pose.jsonl
node tools/pose/edge.cjs dist/*.html
node tools/pose/preview.cjs /tmp/poses.png
node tools/health/qa.cjs dist/*.html 2
```
