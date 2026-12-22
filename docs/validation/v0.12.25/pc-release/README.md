# PC 출시 전 검사 · 2026-12-22 KST

codex/demon-lord-v0.12.25 · bb50b72 · P13. 게임·보스·에셋·저장 규칙 변경 없음. Chromium 156, 격리된 로컬 저장. PC 자동 입력과 모바일 화면 에뮬레이션이다.

## 실행 방법

저장소 루트에서 playwright-core와 CHROME 환경변수(Chromium 실행 파일) 사용. 출력은 별도 작업 디렉터리에 둔다. visual.cjs는 스크립트 폴더에 검수용 화면을 남긴다.

    node build.mjs
    h=$(realpath dist/Demon-Lord-v0.12.25.html)
    node --test king/lineage.test.mjs king/presentation.test.mjs
    node tools/pc-release/verify.cjs "$h"
    node tools/pc-release/dice.cjs "$h"
    node tools/pc-release/visual.cjs "$h"
    node tools/pc-release/end.mjs "$h" /tmp/pc-end.json

## 검증 범위

- 04·57. 1280×800 및 844×390 전장 중앙에 양측 근접이 모이고 후방 윈드러너와 사제 좌표가 유지됐다. 픽셀 렌더링 확인. be8ac99 대비 pixels, roster, motion, index 동일, CSS 변경 이력은 styles.txt 참고. 기존 색·외형 유지가 기준이며 전체 에셋의 청감·미술 평가는 별도다.
- 11·12. 전 유물 SVG 고유성 단위 검사. 보통 5R 시드 9 시험 자금 100G에서 공명의 종 14G 구매, 재접속 86G. 상점·슬롯·목록 그림 일치, PC 호버와 390×844 및 844×390 터치 메뉴에서 이름·설명 확인(relic.txt).
- 15·17. 구 모드와 주사위 모드 각각 다섯 저장키로 20R 선택 및 두 번 복구 시 중복 지급 없음. 고정·재굴림·변환·운명과 가득 찬 유물 교체 및 판매 후 재접속 확인(dice.txt). 모의 구버전 저장이며 모든 과거 사용자 파일을 대표하지 않는다.
- 18. 각인 4조합 8종의 판정과 화면 이벤트 일치. 1366 화면에서 첫 8.35초에는 희생·최후의 발악이 없어 22.35초까지 재검증해 확인했다(final.jsonl, later.jsonl). 페이지 오류 없음.
- 16·92. core.txt 20건 통과. [기존 무노드 2,000판](../composition-summary.csv) 재집계에서 6+2 목표 157/500, 4+4 목표 325/1000, 네 종족 각 2명 목표 259/500. 같은 100시드의 고정 목표이며 실제 최종 편성이 다를 수 있다. 혼합도 유효하나 4+4 내 0~75승 편차가 크다. [훈련·서약 실험](../front-path/README.md)은 다른 시드여서 직접 증감 비교 불가. 조합 가치 균형은 보류.
- 90·208. 시드 93002, 훈련과 kin 4단계, 4+4. 엔진 봇의 60R 전투 직전 상태에서 1280×720 브라우저로 시작, 전투 스킵 후 승리, 재접속 및 원정 결과 클릭으로 클리어 확인. 기록 60건, 마석 29개 유지, 오류 없음. 독립 재실행 end.json 동일. 사람의 PC 1~60R 연속 플레이는 남아 있다.

## 다음 출시 작업

91. 중앙 교전 때 아군과 적을 구분하기 쉽도록 기존 진영 표시와 체력바 대비를 먼저 점검한다. 공격 이펙트 추가는 피격 숫자를 가릴 수 있어 보류한다. 1280×720에서 겹침과 각인 발생 전후를 캡처해 비교한다.

93. 현재 빌드 산출물은 HTML이다. 저장소에서 Windows 배포 패키지를 확인하지 못했다. 다음은 Windows 설치·오프라인 실행·업데이트 후 저장 유지·제거 후 재설치 시험과 폰트·사운드·그래픽 권리 증빙 점검이다. 브라우저 저장 위치가 바뀌면 기존 진행이 보이지 않을 수 있다. 실제 배포 방식은 미확정이다.

[Steamworks 온보딩](https://partner.steamgames.com/doc/gettingstarted/onboarding)과 [심사 안내](https://partner.steamgames.com/doc/store/review_process) 기준으로 출시 예정 페이지 최소 2주 공개, 페이지 공개 목표 최소 7영업일 전 심사 제출 권고를 일정에 반영한다. 계정·비용·대기 기간 충족 여부 미확인. 외부 제출과 배포 없음.
