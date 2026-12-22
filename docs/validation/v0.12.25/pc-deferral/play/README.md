# 특화 반복 확인과 전투 결과 대조

2026-12-22 KST · v0.12.25 P13 · REQ-183, 186

[기준 커밋 66bc9da](https://github.com/Lozii256/demon-lord/commit/66bc9da7139ab747fcbf790d08ae850486c981ad)에서 보통 28~40R의 13회 연속 확인을 재현했다. 이 구간 내내 2번 병사 다크엘프 스나이퍼의 1차 특화 한 건이었다. 쉬움은 30R로 끝나므로 별도로 조사했다.

| 난이도·시드 | 해상도 | 전투 전 특화 확인 | 원정 전체 버튼 클릭 | 두 빌드에서 동일한 결과 |
|---|---|---:|---:|---|
| 보통 1 | 1600×900 | 0 → 0 | 93 → 93 | 18·19·20R 패배, 20R 탈락, 마석 4 |
| 보통 3 | 1280×720 | 13 → 1 | 171 → 159 | 25·28·40R 패배, 40R 탈락, 마석 12 |
| 쉬움 3 | 1280×720 | 9 → 1 | 146 → 138 | 20R 패배, 30R 완주, 남은 생명 3, 마석 16 |

기준판은 매번 ‘특화 미루고 전투’를 눌렀다. 수정판은 보통 28R, 쉬움 22R에 ‘계속 미루고 전투’를 한 번씩 눌렀다. 이 선택을 사용한 두 원정에서 버튼 클릭이 합계 20회 줄었다. 클릭 수는 설정과 난이도 선택부터 종료 화면까지 성공한 버튼 클릭 수다. 키 입력과 드래그, 라운드 표시용 기록은 제외했다. 스킵과 권능 선택을 포함한 나머지 입력 순서는 일치했다.

- 특화 가능 버튼은 보통 28~40R, 쉬움 22~30R에 계속 표시됐다. 보통에서 숙련은 전투 직전 15.33에서 25.29로, 쉬움에서 15.01에서 31.73으로 늘었다. 두 원정 모두 1차 선택은 보류 상태였다.
- 두 빌드에서 각각 90전을 비교했다. 전투 직전 원정 상태 90쌍의 SHA-256, 편성, 전투 시간, 결과, 자원과 성장 기록이 일치했다. 1R 결과·2R 준비·첫 전직·종료 시 새로고침 복구를 빌드별 12회 확인했다. 브라우저 예외, 콘솔 오류·경고는 없었다.
- 시험은 신규 프로필의 노드 0개, 무서약, 3배속, 소환·진화 연출과 소리 끄기 조건으로 진행했다. [앞선 보통 원정](../../pc-flow/play/README.md)의 영입·강화·구매 방식을 따랐다. 권능 사용은 시드 1의 17R 귀환, 시드 3의 15·30R 파멸로 정하고 다른 위기창에서는 아끼기를 눌렀다. 첫 전투를 제외하고 스킵했다.
- Chromium 156.0.8078.129의 실제 개발판 HTML에서 마우스와 키보드 입력을 자동화했다. 32비트 시드만 고정하고 원정 상태를 직접 수정하지 않았다. 이 기록으로 사람이 느끼는 편의성이나 일반적인 완주율을 판단할 수 없다. 새 병사 또는 다음 단계가 열린 경우는 이 세 원정에 등장하지 않았다.

## 빌드 확인

| 구분 | HTML SHA-256 |
|---|---|
| 기준 | `5f19d9b637e63e0c88c44dc8850e2065a86bfb4b6047f2ea4b9d8481c5dda92a` |
| 수정 | `7f3ccb001bd87e0ec3f069940054827e631759af6c9f59c7ffadd0d90d2b37e6` |

전투 교본 구입 시 특화 목록을 갱신하는 수정까지 반영한 뒤 세 원정을 다시 실행했다. 위 표의 결과는 최종 빌드 기준이다. 교본을 구입하는 상황은 [별도 검사](../../../../../tools/pc-deferral/node-unlock.mjs)에서 다룬다.

## 원본과 재현

보통은 [기준](before/)과 [수정](after/), 쉬움은 [기준](before-easy/)과 [수정](after-easy/)에 기록했다. 각 JSON의 attempts에는 전투 전 원정 상태 해시와 특화 가능 병사 ID·단계·이름·숙련, 수동 진입 버튼 노출 여부를 담았다. prompts에는 화면에서 읽은 제목과 병사 ID·단계를, actions에는 조작 순서를, rounds에는 라운드별 전투 결과와 편성을 담았다. checks는 새로고침 전후의 진행 상태·자원·후보·병사·전투 기록·유물·마석·노드를 대조한 결과다. UI 알림 상태는 원정 상태 해시의 범위 밖이다.

저장소 루트에서 Node 24로 `node docs/validation/v0.12.25/pc-deferral/play/compare.mjs`를 실행하면 보관된 입력과 결과를 검산할 수 있다. 아래 명령으로 새 임시 폴더에 재실행할 때는 playwright-core와 한글 글꼴을 준비하고 CHROME 환경 변수에 Chromium 경로를 지정한다.

```bash
set -euo pipefail
d=docs/validation/v0.12.25/pc-deferral/play
w=$(mktemp -d)
for variant in before after; do
  ref=$(git log -1 --diff-filter=A --format=%H -- "$d/compare.mjs")
  if test "$variant" = before; then ref=66bc9da7139ab747fcbf790d08ae850486c981ad; fi
  mkdir "$w/build-$variant"
  git archive "$ref" king '*.mjs' package.json | tar -x -C "$w/build-$variant"
  (cd "$w/build-$variant" && node build.mjs)
  html="$w/build-$variant/dist/Demon-Lord-v0.12.25.html"
  PC_MODE=normal node "$d/expedition.mjs" "$html" "$w/$variant" 1 3
  PC_MODE=easy node "$d/expedition.mjs" "$html" "$w/$variant-easy" 3
done
node "$d/compare.mjs" "$w"
```
