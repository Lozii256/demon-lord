# 보통 17~19R 독립 검수

2026-12-22 KST · v0.12.25 · REQ-157~163 · 기준 `4bbe959e71a6d7e48f8acfbebc44ef89f0e6fd9e`

**검수 결과** 84,001~84,100의 원거리 목표 3개, 총 300쌍에서 안내를 따르는 봇의 연패와 중간 탈락이 줄었다. 60R 승리는 양쪽 모두 0건이다. 게임에는 도움말만 반영하며 전직, 이동, 위기 선택은 플레이어가 한다. 봇 결과를 사람의 실제 준수율이나 체감 난이도로 일반화할 수 없다.

| 지표 | 기존 | 안내 준수 |
|---|---:|---:|
| 17~19R 중 연속 패배한 원정 | 184 | 174 |
| 17~19R 모두 패배 | 79 | 60 |
| 20R 진입 / 진입자 평균 목숨 | 57 / 1.298 | 88 / 1.375 |
| 25R 진입 / 진입자 평균 목숨 | 20 / 1.600 | 39 / 1.564 |
| 60R 진입 / 승리 | 1 / 0 | 1 / 0 |

- 20R에 새로 진입한 경우는 32건, 기존만 진입한 경우는 1건이다. 양쪽 모두 도달한 56쌍은 목숨 합계가 73→84로 늘었다. 10쌍이 개선됐고 감소한 쌍은 없었다.
- 25R에 19건이 새로 진입했다. 기존 20건은 모두 진입했고 목숨 합계는 32→35였다. 2쌍이 개선됐고 감소한 쌍은 없었다. 전체 진입자 평균은 소폭 하락했다.
- 혼합·유동 대조 120쌍은 도움말 적용 기회가 없었다. 양쪽 완주는 각각 89건이다. 탐색 단계 82,099의 두 완주는 시드가 같다. 83,028의 안내 준수 완주는 범위를 좁히기 전 사례다.

## 증거와 한계

- `baseline`은 기준 커밋의 테스트 248건과 빌드, 관리 문서, 선행 16개 표를 검증했다. 기준 시점 배포 차단 항목은 28개다. 별도 작업본에서 신규 테스트 5건과 도움말 변경 빌드 7,528,448바이트를 확인했다. SHA-256은 `cf2b9b4a581cf29317a87ed056ccdc982ff880e6439c1307fdf7e3811aafa225`다.
- `reference`는 80,001~80,100의 선행 growth26 L 경로 400건을 재실행했다. 종료 상태와 17R 이후 1,006전의 공통 필드가 일치했다.
- `recount`는 개발용 집계 코드를 불러오지 않고 정책, 시드, 재사용 관계, 목숨 증감과 구출 회복을 검사했다. 본 비교 6단계의 실행 경로 6,263건과 재사용 11,513건을 구분했다. 17R 이후 36,216전 중 보스 5,435전은 같은 시드와 라운드의 적 시작 상태 지문이 826개 묶음 모두 일치했다. 7개 표 1,513행 63,663개 셀과 counts.json을 확인했다. 실수는 소수점 다섯째 자리 반올림을 허용했다.
- `audit`·`finish`·`guided`·`applied`는 20개 표본에서 17R 재개와 연속 진행을 비교했다. `replay`는 격리된 기준 코드에서 동일한 전직·이동·위기 선택만 재현해 1R부터 586전의 시작 상태, 전투 결과, 정산 전후 상태를 비교했다. 보스전 108회, 전직 282회, 추가 이동 호출 180회, 위기 선택 28회가 포함된다. 전투·성장·보스 등 11개 기존 파일의 해시도 비교했다.
- `scope`는 합성 상태에서 실제 다크엘프·사제 4·4 및 6·2의 17~19R 안내 816회, 범위 밖 기존 문구 일치 1,693회, 수동 이동 90회, 귀환 문구 408회, 4·4의 19R까지 첫 치유 전직 추천 32회와 제외 1,653회를 확인했다. 대상 판정은 실제 편성으로 한다. 2·6에는 새 안내를 적용하지 않는다. 화면 조작과 가독성은 별도 검수 대상이다.

## 재현

저장소 루트에서 Bash, Git, xz, Node.js 24.24.0 및 Python 3.12.16을 사용했다. 압축 원본은 현재 체크아웃의 파일을 그대로 사용한다. 기준 빌드와 로그는 임시 디렉터리에 둔다.

```bash
set -euo pipefail
qa=docs/validation/v0.12.25/streak19/qa
tmp=$(mktemp -d)
mkdir "$tmp/base"
git archive 4bbe959e71a6d7e48f8acfbebc44ef89f0e6fd9e | tar -xf - -C "$tmp/base"
(
 cd "$tmp/base"
 node tools/check-handoff.mjs > "$tmp/handoff.log"
 if node tools/check-handoff.mjs --release > "$tmp/release.log" 2>&1
 then
   exit 1
 fi
 node build.mjs
 npm test > "$tmp/npm.log" 2>&1
 node --test king/presentation.test.mjs king/choreo.test.mjs king/roster-art.test.mjs king/v01223.test.mjs tools/bot-audit-zero.test.mjs king/v01224.test.mjs king/v01225.test.mjs > "$tmp/extra.log"
 node --test tools/balance-search/model.test.mjs tools/balance-search/{split,ranged18,ranged3,front-focus,growth26}/*.test.mjs > "$tmp/search.log"
 python3 -B tools/balance-search/growth26/verify.py > "$tmp/g26.log"
)
here=$PWD
(cd "$tmp/base" && python3 -B "$here/$qa/baseline.py" "$tmp") | cmp - "$qa/baseline.json"
node --test tools/balance-search/streak19/*.test.mjs
node "$qa/scope.mjs" "$tmp/base" | cmp - "$qa/scope.json"
node "$qa/audit.mjs" "$tmp/base" | cmp - "$qa/audit.json"
for mode in finish guided applied
do
 node "$qa/audit.mjs" "$tmp/base" "$mode" | cmp - "$qa/$mode.json"
done
node "$qa/reference.mjs" | cmp - "$qa/reference.json"
python3 -B "$qa/recount.py" | cmp - "$qa/recount.json"
```
