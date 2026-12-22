# Windows 개발판 실행 검사 · 2026-12-22 KST

개발 기준 codex/demon-lord-v0.12.25, 시작 8a7ffa4. 실행기와 검증 도구만 변경했다. 캐릭터, 판정, 밸런스, 기존 프로필과 공개판은 유지한다.

- 44261e9 [최초 검사](https://github.com/Lozii256/demon-lord/actions/runs/51005449959)에서 Windows PowerShell이 Get-FileHash를 찾지 못해 정상 게임이 실행되지 않았다. 심각도 높음. Edge 단독 저장 검사는 통과했다.
- 3542557 [수정 후 재검](https://github.com/Lozii256/demon-lord/actions/runs/51005691448)에서 .NET SHA256 검사로 대체하고 전체 압축 해제 후 한글·공백·특수문자 경로에서 Play.cmd를 실행했다. 최초 설치와 기존 HTML 교체를 서로 다른 Windows 러너에서 확인했다. 손상된 입력, 설치 잠금 중 쓰기, 실행 중인 전용 프로필로 재시도는 모두 거부했다. 교체 시 기존 HTML이 백업되고 임시 파일은 남지 않았다. 전용 프로필의 Edge 앱 프로세스 시작을 검사했다. 이어서 Playwright로 별도 오프라인 Edge 프로필을 열어 주사위 선택 전 재실행·동일 HTML 교체 후 상태와 선택 확정을 검사했다.
- 47ed0c0 [빌드 일치 및 진행 검사](https://github.com/Lozii256/demon-lord/actions/runs/51005984241)에서 Windows 체크아웃의 자동 줄바꿈 변환을 끄고 1R 승리 후 2R 준비 상태 복원을 추가했다. Windows에서 실제 창을 보는 사용자 평가, 코드 서명, Steam 설치·업데이트는 범위 밖이다.
- 별도 오프라인 Chromium 156에서 0a0e48fd→7ce95e45로 교체했다. 보통 시드 51776148에서 영입과 전투 후 2R 준비, 행동력 7, 골드 7, 목숨 3, 기록 1건. 종료·재실행·교체 후 동일했다. 최초 HTML과 새 HTML은 서로 다른 개발 리비전이다. 기존 웹 브라우저 저장은 자동으로 이전하지 않는다.

## 재현

저장소 루트에서 Node 24, Python 3, playwright-core 및 CHROME 환경변수 사용. BASE는 3319728 빌드다. 검증은 새 임시 디렉터리와 독립 프로필에서 수행한다. Windows 전용 검사는 .github/workflows/windows-development.yml에 정의되어 있다.

    node build.mjs
    python3 tools/windows/test_build.py
    python3 tools/windows/build.py dist/*.html DemonLord-v0.12.25-Windows-R2.zip
    node tools/windows/progress.cjs "$BASE" dist/*.html
    node tools/windows/restore.cjs dist/*.html "$(mktemp -d)"

build.txt는 전달용 파일명과 SHA256이다. zip-progress.json과 zip-restore.json은 ZIP 내부 파일을 사용한 결과다. package.txt는 잘린 HTML 거부, 기존 ZIP 보호, 실행기와 본문 해시 일치 및 패키지 구조 검사다.

최종 Windows 신규·갱신 두 작업 모두 통과했다. [작업 로그 발췌](edge.json)에서 두 ZIP의 크기 5,048,082바이트와 전체 SHA256이 전달본과 일치한다. 1R 승리 후 2R 준비 상태의 저장·재시작·동일 버전 교체를 Windows Edge에서도 확인했다.
