### 18R 다른 조합의 기준 표본

v0.12.25 P13, fb7188d. 보통, 0노드, 무서약, 숙련 편성 실험. 시드 73001~73100 각각에서 6정책으로 실제 영입·전직·교체·배치·권능 선택을 진행했다. 18R에 도달하지 못한 시드는 종료 라운드를 남기고 고정 재전에서는 제외한다. 18R 도달 후 목표 미완성인 경우도 파일을 만든다.

- 숫자는 해골·다크엘프·사제·뱀파이어·데몬의 인원 순이다. 02600과 06200은 2·6, 6·2 원거리 편성이다. 04220·04202·24200은 다크엘프 4·사제 2와 다른 두 병사를 쓴다.
- flex는 같은 편성 실험에서 매 목표 재평가 때 flexibleGoal을 사용한다. 이 경우 exact는 마지막으로 재평가한 목표와 일치한다는 뜻이다. 영입·교체는 다른 다섯 목표와 같은 composition-audit의 규칙이며, 일반 숙련 봇 도구와 교체 우선순위가 다르다.
- 18R의 R.start 직전 상태를 복사하고 권능 처리 후 전투 요약까지 평소와 동일하게 실행한다. 실험용 프로세스에서만 18R 종료 뒤 정산 전에 멈춘다. 이 자료만으로는 이후 성장 및 완주를 판단할 수 없다.
- samples.csv에서 reachedRanged는 실제로 근접이 없었던 도달 수, exact는 목표 편성 완성 수다. won은 전체 도달 중 전투 승리, exactWon은 완성 표본의 승리다. firstDownWithin5는 첫 전사가 5초 이하인 전투 수다. handUsed는 권능 보류를 제외한다.

저장소 루트에서 Node 24, Python 3, xz를 사용한다. 아래 p는 이 파일과 스크립트를 담은 폴더다. JSONL의 sha256은 각 준비본과 원래의 권능 처리 후 전투 요약을 함께 담은 JSON 파일의 해시다. 재생성 시 모든 파일의 해시와 시드별 결과를 검사할 수 있다.

```bash
set -e -o pipefail
p=docs/validation/v0.12.25/ranged18
w=$(mktemp -d)
for id in 02600 06200 04220 04202 24200 flex; do
  node "$p/samples.mjs" "$w/prep" "$id" 73001 73100 >> "$w/samples.jsonl"
done
python3 "$p/samples.py" "$w/prep" < "$w/samples.jsonl" | cmp - "$p/samples.csv"
xz -dc "$p/samples.jsonl.xz" | cmp - "$w/samples.jsonl"
node "$p/samples-check.mjs" "$w/prep" "$w/samples.jsonl"
node "$p/guard-b.mjs" "$w/prep" | cmp - "$p/guard-b.json"
```
