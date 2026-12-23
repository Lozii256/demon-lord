# DEMON LORD · 나쁜 용사, 착한 마왕 B86

2026-12-24 KST 개발판. B85 8fabe45352493f80f1b602720fb7bfb2db4f024d 기반. 기존 공개 B80과 노드는 그대로다.

압축을 풀고 dist/index.html을 열거나 단일 파일 DemonLord-B86.html을 PC 브라우저에서 연다. 10웨이브 카인 격파 후 결과 화면에서 **스테이지 2 진입**을 선택한다. 기존 B85 클리어 기록이 같은 브라우저 저장 영역에 있으면 로드로 시작할 수 있다. 별도 파일이나 공개 데모의 기록이 자동으로 옮겨지지는 않는다. 임시 원정은 탭을 닫으면 사라진다.

- 11~20웨이브 성 외곽, 15 도개교 기사대, 20 아델을 추가했다. 전직과 남은 하트, 각인, 유물, 주사위 면은 유지한다. 전직 공적은 구간별로 계산한다.
- Node 24에서 node qa86/standalone.cjs로 단일 파일을 다시 만든다. HTML SHA-256은 2e5220e5f7f7b34a8acead96c309115c31d80b997ba8df0fd49d5d1ffd3f3e93이다.
- node test-b86.cjs로 19개 신규 검사를 실행한다. 현행 16종 통과와 별도 구판 비교 2건 실패는 qa86/docs/TEST_PLAN.md를 참고한다.
- GitHub qa/reboot/B86의 B86.patch는 B85에 적용하는 복원용이다. B86 ZIP에는 이미 변경이 반영돼 있다.

분할 파일을 순서대로 합친다. cat DemonLord-B86.zip.part* > DemonLord-B86.zip

ZIP SHA-256은 444176775a24b76bfa1d55b21f8e2cb5c0c9dc9a52fe00a1f072092c7e4da22e이다. 새 폴더에 풀어 216개 파일을 대조하고 test-b86과 test-app을 다시 실행해 통과했다. 재생성한 HTML과 원본은 바이트 단위로 일치했다.
