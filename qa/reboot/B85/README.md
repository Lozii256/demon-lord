# DEMON LORD · 나쁜 용사, 착한 마왕 B85

2026-12-24 KST 개발판. B84 91626368f08829d1261416943596a2dc0a6e6239 기반. 공개 B80 유지.

압축을 풀고 dist/index.html을 연다. 게임 시작으로 새 원정을 시작하거나 로드로 이어간다. 옵션과 도감에서 설정과 게임 방법을 확인한다. 노드는 4개 성장 갈래 미리보기다. Exit는 게임 화면과 음악을 멈춘다. 임시 플레이는 탭을 닫으면 사라진다. 공개 데모와 로컬 실행본은 저장 위치가 다르다.

- 단일 HTML 재생성은 압축을 푼 폴더에서 Node 24로 node qa85/standalone.cjs 실행. DemonLord-B85.html SHA-256은 717d96386b0b5ff1a54c1207973b1acf698fe0d181db0ec43093b6ad2d80d9d9.
- node test-b85.cjs로 신규 19건을 확인한다. 현재 자동 검사 15종 통과. 구판 비교 2건은 B84와 동일 실패. 세부 내역은 qa85/docs/TEST_PLAN.md에 있다.
- GitHub qa/reboot/B85의 복원 패치는 B84 기준이다. 이미 B85 ZIP을 풀었다면 추가 적용할 필요가 없다.

분할 파일을 순서대로 합친다. cat DemonLord-B85.zip.part* > DemonLord-B85.zip

ZIP SHA-256은 765b16865cea1c2779e358ddb682ff9fe7a7ef3faaae12b779dedbc5dc99c944이다. 새 폴더에 풀어 216개 파일을 대조하고 test-b85와 test-app 통과, HTML 재생성 바이트 일치 확인.
