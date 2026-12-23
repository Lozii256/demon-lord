# B64 검증과 복원

## B64 적용 당시

- Edge 1280×720에서 별도 메모리 저장소와 가상 시간을 사용했다. 전투 8건, 대검 14타, 결과 모달 8회, 페이지 오류 0건을 확인했다.
- Node 선별 검사 6건과 휴대용 실행본의 다섯 장착 조건, 재로드 및 내장 이미지 참조 118건을 확인했다.
- 48kHz 스테레오 7개 음원의 PCM이 채택한 원본과 일치했다. 1·2·4배속 최대 음량 시험에서 출력 초과가 없었다. 동일한 7타의 전후 비교 구간은 모두 −20.8 LUFS다.
- 원본 증거는 소스 ZIP의 tests64.log, portable64.log, audio64/browser.json, audio64/render.json, audio64/bank.json에 있다. CC0 원본 출처는 audio64/CREDITS.md와 origins.json, 파일 검증값은 files.json에 있다. 이 라이선스 표시는 해당 효과음에 한정된다.

## 저장본 복원

DemonLord-B64-Source.zip을 빈 작업 폴더에 풀고 그 폴더에서 실행한다. HTML 실행만 필요할 때는 별도 설치가 필요 없다. 새 빌드를 만들 때는 기존 파일과 겹치지 않는 이름을 사용한다.

```powershell
python audio64/prepare.py
node pack-imprints.cjs restored.html
node test-imprint-portable.cjs restored.html
node --test test-sound.cjs test-fx.cjs test-b62.cjs test-descent-ui.cjs test-legend-ui.cjs
Get-FileHash -Algorithm SHA256 restored.html
```

Windows에서 Edge 검사를 다시 할 때는 위 명령 뒤에 아래 두 명령을 실행한다.

```powershell
.\audio64\battle.ps1 -Game restored.html
.\audio64\run.ps1
```

## 2026-12-23 KST 복구 확인

소스 ZIP의 335개 파일이 작업본과 같음을 독립 검산했다. 복구 ZIP을 새 폴더에 풀어 4개 원본의 해시, 두 ZIP의 CRC를 확인했다. 내장 PCM을 다시 만들고 HTML을 재빌드해 원본 SHA-256과 일치함을 확인했다. 휴대용 실행 검사와 선별 회귀 6건 모두 통과했다. 브라우저 8건은 B64 개발 당시의 실행 기록으로, 이번 저장에서는 해당 로그를 대조했다. 실제 게임 실행 중인 브라우저의 사용자 세이브는 조회하거나 백업하지 않았다. 본편 전용 check-handoff.mjs는 독립 리부트 소스에 포함되지 않는다.
