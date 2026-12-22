# 체력바 교차 수정과 Windows 비공개 실행 패키지 · 2026-12-22 KST

codex/demon-lord-v0.12.25 · 기준 3319728 · 표시 전용 보정. 겹침을 방지하기 위해 입장, 이동 보간, 타격 정지, 권능 대기 시 화면에서 실제 그려진 바와 숫자의 위치를 읽고 세로 여백을 확보한다. 체력바에 우선권을 준다. 판정·기존 색상·저장 키·공개 버전은 그대로다.

## 독립 QA

보통 2R 각인, 18R 다인전, 20R 보스에서 1280×720 및 1600×900, 1·3배속 12조건을 Chromium에서 검사했다. 화면에 보이는 사각형의 교차를 쌍별·프레임별 집계했다. 같은 교차가 여러 프레임에 걸쳐 기록될 수 있다.

| 빌드 | 표본 프레임 | 바끼리 | 숫자와 바 | 숫자끼리 |
|---|---:|---:|---:|---:|
| 0a0e48fd | 1920 | 326 | 30 | 1 |
| 7ce95e45 | 1913 | 0 | 0 | 0 |

기준판에서 주로 같은 편의 체력바가 포개졌다. 수정판 페이지 오류 0건. 18R 권능 창 뒤 버튼은 정상 차단된다. 별도 18R 3배속 재검사에서 모달 제외 216개 버튼 중심이 모두 클릭 가능했다. 병렬 부하 중 18R 1배속 프레임 간격 중앙값 33.4~49.9ms. Windows 실제 성능이나 모든 조건에서의 무교차를 보장하지 않는다. 수직 여백이 완전히 부족하면 원래 위치를 유지한다.

npm 199건, 추가 27건, 좌표 3건 통과. 60R 결과 및 재시작 회귀 기록은 restart.json 참조.

## Windows

5,047,641바이트 ZIP은 Edge 앱 창을 이용하는 개발용 패키지다. 압축 해제 후 Play.cmd 실행. 전용 프로필이므로 기존 웹판 저장은 자동 이전되지 않는다. SHA256과 CRC, 내부 파일 일치 검사 통과. Linux Chromium에서 네트워크를 차단하고 기존 빌드→수정판 교체 및 동일 파일 교체 시 저장을 검사했다. 임의 시드의 주사위 선택 대기 시간 초과가 있어 선택지가 있는 시드 51776148로 재현 조건을 고정했다. 재실행·교체 후 선택 직전의 주사위와 자원을 유지하고 선택까지 완료했다. Windows PowerShell 및 실제 Edge 실행, 업데이트와 설치 경로 검증은 남아 있다. 보안 설정 우회 및 배포 없음.

## 재현

CHROME을 Chromium 실행 경로로 지정하고 저장소 루트에서 실행한다. BASE는 3319728의 별도 HTML 경로다.

    node build.mjs
    h=$(realpath dist/Demon-Lord-v0.12.25.html)
    node tools/health/qa.cjs "$BASE"
    node tools/health/qa.cjs "$h"
    node tools/health/controls.cjs "$h" 18 3
    python3 tools/health/sum.py docs/validation/v0.12.25/health/{base,after}.jsonl
    node --test king/health-layout.test.mjs
    npm test
    node --test king/presentation.test.mjs king/choreo.test.mjs king/roster-art.test.mjs king/recovery.test.mjs king/v01223.test.mjs king/v01224.test.mjs king/v01225.test.mjs
    node tools/pc-route/restart.mjs "$h" /tmp/restart.json
    python3 tools/windows/build.py "$h" /tmp/DemonLord-v0.12.25-Windows.zip
    node tools/windows/offline.cjs "$BASE" "$h"
    node tools/windows/restore.cjs "$h" "$(mktemp -d)"
