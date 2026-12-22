# 적 퇴장 검증 · v0.12.25 R5.1 · 2026-12-22 KST

기준 86936ae1ecefcd086ef2bfafcbca4987fdb9a68b. 기존 사망 이벤트와 8틱 퇴장에만 적용. 판정·사운드·시간 변경 없음. 빌드 해시는 package.txt 참조.

- 보완 전 독립 Chromium 검수 initial/timed.jsonl 대 R4 base.jsonl, 시드 93002 four12. 2R 1·3배속과 14R 3배속, 효과 끄기와 모션 감소 총 5회 1027프레임. 18/18건, 208표본, 동시 최대 3명. 체력바 숨김·잔불·입력 통과 확인. 아군 기존 퇴장 유지. 제한 설정 신규 효과 0. 승패·목숨·정산 수·시간 동일. 오류 및 잔여 0.
- initial 폴더 초기 병렬 concurrent.jsonl 17/18, 1차 순차 final.jsonl 16/18. 모두 14R 3배속에서 일부 미관측. 단독 recheck.jsonl 8/8. 초기 로그는 프레임 간격이 없어 원인 확정 불가.
- revival.json 별도 엔진 실험용 복제 편성에서 242틱 부활 시 사망 기록 없음. 실사용 저장 변경 없음. 부활 화면은 미검수.
- regression.txt 199 통과, unit.txt 관련 15 통과. initial/critical.jsonl 기존 타격 회귀 733프레임 피해 158·치명 6건. update.json R4→R5 오프라인 2R 저장 해시 동일. Windows 실기·사람 체감 미확인.

CHROME 환경 변수에 Chromium 경로를 지정한다.

```sh
node build.mjs
node tools/fall/jump.cjs dist/*.html > /tmp/fall.jsonl
python3 tools/fall/check.py /tmp/fall.jsonl docs/validation/v0.12.25/fall/base.jsonl
node tools/fall/jump.cjs dist/*.html --slow
node tools/fall/revival.mjs
```

## 3배속 프레임 누락 보완

14R에서 프레임 콜백에 180ms 지연을 추가했다. 3배속에서 한 번에 10.8틱이 진행되어 8틱 퇴장 구간 전체를 건너뛸 수 있다. 새 빌드는 이때만 마지막 적 위치에 입력을 받지 않는 잔불을 240ms 띄운다. 사망한 유닛을 다시 표시하거나 진행을 늦추지 않는다.

- jump-before.jsonl 6/8 → jump-after.jsonl 8/8. 본체 6건, 100번·106번 각각 잔불 1건. 아군·중복·잔여·오류 0, 승리 12.55초 목숨 3 동일. jump-limits.jsonl 제한 옵션 2회 효과 0.
- 보완 후 병렬 실행 primary-only.jsonl에서 본체만 세는 옛 검사는 14R 7/8. 이 실행에서는 보완 잔불을 계측하지 않아 전체 표시 여부 미확인.
- 재현은 jump.cjs --slow 및 --slow --limits 후 python3 tools/fall/jump.py docs/validation/v0.12.25/fall/jump-{before,after,limits}.jsonl 실행.
- 최종 timed.jsonl 5회 1000프레임. 2R과 14R 총 18/18건, 효과 표본 199건. 제한 설정 신규 효과 0, R4 정산 동일.
