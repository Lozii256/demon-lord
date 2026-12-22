# PC 단축키·입력·저장 독립 검수

2026-12-22 KST · v0.12.25 · REQ-181~182 · [기준 7d5cadc](https://github.com/Lozii256/demon-lord/commit/7d5cadce1c5af00c9ae1f0d9f37d67e6ee42ecd6)

**최종 빌드 5f19d9b6에서 65건 통과.** Linux 헤드리스 Chromium 156.0.8078.129, 한국어, 1280×720·1600×900. 페이지 예외와 콘솔 오류·경고는 0건이었다. 게임 개발 담당과 별도로 실제 HTML을 조작하고 저장값과 표시 상태를 비교했다.

| 검사 | 기준판 | 최종판 | 증거 |
|---|---:|---:|---|
| 보통 1R, 시드 20261222, 키 조합·창 전환·일반 조작 | 13/33 | 33/33 | [기준](before.json) · [최종](after.json) |
| 버튼 4개에 포커스 후 Ctrl+Space, Ctrl+Enter | 4/8 | 8/8 | [기준](focus-before.json) · [최종](focus-after.json) |
| 보통 1R, 시드 1812026, Enter 반복과 저장 복귀 | 미실시 | 24/24 | [최종](enter.json) |

## 재현과 판정

- **높음**　준비 중 Ctrl+F와 Alt+F가 전투를 시작했다. Ctrl+M, Ctrl+Space, 입력기 조합 중 M은 주사위와 함께 행동력 5→4를 기록했다. 최종판에서 모두 준비 상태와 원래 저장값을 유지했다.
- **높음**　Space 충전 중 N·B·S·설정·Tab·Esc를 누르거나 다른 버튼에 초점을 옮겨도 Space를 놓으면 주사위를 굴렸다. 최종판은 충전을 취소했다. Tab으로 난이도·상점 버튼에 이동하고 Space로 활성화해도 행동력을 쓰지 않는다.
- **중간**　Ctrl+N, Ctrl+S, Meta+B와 설정 음량 입력 중 N이 창을 열고, 전투 중 Ctrl+Space가 일시 정지했다. 최종판에서 잘못된 동작이 사라졌고 일반 N·B·S·M·F·Space, 일시 정지·재개와 Esc는 유지됐다.
- **높음**　주사위·전투·군단 노드·상점 버튼에서 Ctrl+Space를 누르면 기준판은 모두 행동력을 소모했다. 최종판에서 Ctrl+Space와 Ctrl+Enter 모두 버튼 클릭과 저장 변경이 없었다. 서약 탭을 연속 선택해도 초점이 닫기 버튼으로 돌아가지 않았다.
- **구매와 복귀**　마석 40개가 있는 시험용 저장으로 두 해상도에서 각각 11개 동작에 Enter를 한 번 누른 뒤 떼기 전 3회 더 반복했다. 훈련 1개와 서약 2개만 구입했고, 장착과 해제 후 재장착까지 거쳐 재접속 시 마석 37개와 서약이 유지됐다. 초기 검사에서 새로고침 시 준비한 초기값으로 돌아간 사례가 1회 있었고 동일 조건 재실행에서는 발생하지 않았다. 매 로드 시 실행되던 조건부 시험 초기화 코드를 제거하고 최초 1회만 시험 저장을 넣은 뒤 세 차례 재검사했다. 24건씩 결과가 모두 같았다. 최초 사례의 원인은 단정하지 않는다.

[검산 결과](audit.json)에서 기준판과 최종판의 107개 내장 모듈 중 king/ui.mjs만 달랐다. 나머지 HTML·스타일·음악과 199개 보호 파일이 동일했다. 브라우저 자동 검사로 사람의 플레이 만족도와 윈도우 한글 입력기 실기 조작을 평가할 수 없다. 한글 조합·물리 키와 창 포커스 상실은 브라우저 이벤트로 모의했다. Ctrl·Alt·Meta는 브라우저 페이지에 전달된 경우를 검사했다.

## 재현

저장소 루트에서 Node.js 24, playwright-core, 한글 글꼴을 갖춘 Chromium, Python 3.10 이상을 사용한다. CHROME 환경 변수로 실행 파일을 지정한다. 관찰용 observe는 기준판의 예상된 불일치를 기록한다.

```bash
set -euo pipefail
q=docs/validation/v0.12.25/pc-flow/qa
w=$(mktemp -d)
git archive 7d5cadce1c5af00c9ae1f0d9f37d67e6ee42ecd6 | tar -x -C "$w"
(cd "$w" && node build.mjs)
node build.mjs
html=dist/Demon-Lord-v0.12.25.html
node "$q/input.mjs" "$w/$html" "$w/before.json" observe
node "$q/input.mjs" "$html" "$w/after.json"
node "$q/focus.mjs" "$w/$html" "$w/focus-before.json" observe
node "$q/focus.mjs" "$html" "$w/focus-after.json"
node "$q/enter.mjs" "$html" "$w/enter.json"
for f in before after focus-before focus-after enter; do cmp "$q/$f.json" "$w/$f.json"; done
python3 -B "$q/audit.py" "$w/$html" "$html" | cmp - "$q/audit.json"
```
