# REQ-156 독립 검수 기록

2026-12-22 KST · v0.12.25 · 기준 be8ac990dc9feb7d3e0d8486f88c5d272efe1ecf · Node 24.24.0 · Python 3

## 판정과 범위

게임 파일을 수정하지 않고 커밋의 별도 사본으로 기존 회귀 244건과 빌드를 확인했다. 이 사본에 성장 연구 도구만 추가해 성장 검사 4건을 통과했다. [기준 기록](baseline.json)의 활성 150건·공개 차단 28건은 신규 요구를 등록하기 전 수치다. 게임 파일과 독립 HTML의 비교용 SHA-256을 함께 남겼다. 이 검수는 엔진 실행과 집계의 재현성을 확인한다. 사람의 플레이 체감과 출시 가능성은 검증 범위에 포함하지 않았다.

| 확인 사항 | 증거 | 판정 |
|---|---|---|
| 실제 엔진과 L의 일치 | [기준 원정](pristine.json) 및 [재실행](audit.json) | 별도 실험이 없는 원정 12건, 17R 이후 136전에서 전투 본문과 정산 직전·직후 상태의 JSON 해시 일치 |
| 중간 복구와 실험 조건 | [독립 관찰 코드](observer.mjs) 및 [실행기](audit.mjs) | 11개 경로에서 원본 25개 행을 재현, 14개 분기의 21R 준비 복구와 1R부터의 연속 원정 일치 |
| 탐색·검증·혼합 | [독립 재계산](recount.json) | 실제 기록된 경로 2,755개. 21R 이후 25,351전 중 보스 4,455전에서 직접 개입 지표 0. 순위·요인·원정·라운드·쌍 비교 5표 1,325행 53,225개 값 및 선정·건수 파일 일치 |
| 성장과 첫 처치 이후 | [교차 대조](sidecheck.json) | 이전 원정 420개와 성장 기록 1,648전의 아군 13,184명 대조. 303쌍의 재전투에서 앞 두 칸 HP 사건 7,793건을 검산. 성장 표의 도달·승패·주요 전력 항목과 전열 표의 회복 대기·사망 등 핵심 지표 대조 |
| 잔여 목숨 및 평타 S | [추가 계산](supplement.json) | 목숨 표 535행 및 S 표 16행의 전체 값 일치. S 300경로의 최초 표적 변경 전까지 N과 동일한지 확인 |
| 마지막 라운드 | [60R 재실행](final-round.json) | A와 선정안을 함께 쓴 04400.2에서 목숨 2로 60R 진입. 80032 패배 후 1, 80093 승리 후 2로 각각 종료. 80032 정산 직전 복제본의 목숨만 3으로 조정한 별도 대조는 패배 후 2로 종료. 전부 다음 라운드 없음 |

원정의 도달과 승리를 구분했다. 탐색 24개 안 모두 60R 승리 0건이었다. 선정은 사전 기준의 동률 처리 결과다. 보스전에 앞선 성장과 잔여 목숨의 차이는 이후 전투에 영향을 미칠 수 있다. 서로 다른 조합, 정책 및 재실행에 같은 시드가 쓰이므로 기록 수를 독립 표본 수로 해석할 수 없다.

관찰 실행의 목표 변경은 이동 판단 틱 단위다. 제한형 R은 line 8도 6,104틱 바꾸었고, R을 전 직업 조준 보존형으로 판정하지 않았다. S는 기본 공격에 실제로 배정된 대상 단위여서 두 수치를 직접 비교할 수 없다. 개입으로 재전투할 경우 전투 실행 횟수에 두 시도가 포함되고 정산은 마지막 결과만 기록한다. 실제 전투 표본에서 조준·피해·사제 회복 대기·훈련 선택과 보스 조건을 관찰했고, 도발 등 드문 입력은 합성 검사로 별도 확인한다.

## 재현

저장소 루트에서 실행한다. 아래 명령은 임시 디렉터리에 기준 커밋을 풀고 결과를 비교한다. 공개 차단 검사는 기준 커밋에서 28개 차단으로 실패해야 한다. 빌드 파일은 임시 사본에만 생성된다.

```bash
set -e
qa=docs/validation/v0.12.25/growth26/qa
tmp=$(mktemp -d)
mkdir "$tmp/base"
git archive be8ac990dc9feb7d3e0d8486f88c5d272efe1ecf | tar -xf - -C "$tmp/base"
(
  cd "$tmp/base"
  node tools/check-handoff.mjs
  if node tools/check-handoff.mjs --release > "$tmp/release.log" 2>&1; then exit 1; fi
  test "$(grep -c 'release blocked by' "$tmp/release.log")" = 28
  npm test
  node --test king/presentation.test.mjs king/choreo.test.mjs king/roster-art.test.mjs king/v01223.test.mjs tools/bot-audit-zero.test.mjs king/v01224.test.mjs king/v01225.test.mjs
  node --test tools/balance-search/model.test.mjs tools/balance-search/split/*.test.mjs
  node --test tools/balance-search/ranged18/*.test.mjs
  node --test tools/balance-search/ranged3/*.test.mjs
  node --test tools/balance-search/front-focus/*.test.mjs
  node build.mjs
  sha256sum dist/Demon-Lord-v0.12.25.html
  python3 -B tools/balance-search/front-focus/verify.py
  old=docs/validation/v0.12.25/front-focus
  python3 -B "$old/qa/recount.py" | cmp - "$old/qa/recount.json"
  python3 -B "$old/qa/carry-check.py" "$old" | cmp - "$old/qa/carry-check.json"
)
node "$qa/pristine.mjs" "$tmp/base" > "$tmp/pristine.json"
cmp "$tmp/pristine.json" "$qa/pristine.json"
cp -R tools/balance-search/growth26 "$tmp/base/tools/balance-search/"
(cd "$tmp/base" && node --test tools/balance-search/growth26/*.test.mjs)
node "$qa/audit.mjs" . "$tmp/pristine.json" > "$tmp/audit.json"
cmp "$tmp/audit.json" "$qa/audit.json"
node "$qa/final-round.mjs" | cmp - "$qa/final-round.json"
for check in recount sidecheck supplement; do
  python3 -B "$qa/$check.py" | cmp - "$qa/$check.json"
done
```

원본 집계가 진행 중일 때 독립 재실행에 필요한 11개 표본은 먼저 생성된 작업 분할본에서 읽었다. 최종 압축 파일과의 동일성은 recount.py가 같은 25개 행의 해시를 다시 계산해 확인한다. 재현 시에는 저장된 최종 압축 파일을 바로 읽는다.
