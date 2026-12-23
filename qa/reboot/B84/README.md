# 나쁜 용사, 착한 마왕 · 왕좌의 역습 B84

2026-12-24 KST 개발판. 기준 B83 8609d8c95a81d7ff8a0600bc2493ac67c926afff. 공개 B80 유지.

압축을 모두 풀고 dist/index.html로 시작한다. 새 원정 및 이어하기, 게임 방법, 환경 설정을 제공한다. 플레이 도중에는 전투 준비 화면의 ☰ 메뉴에서 메인으로 돌아온다. 저장은 브라우저별로 분리된다. 기존 공개판 기록은 내려받은 파일로 자동 이동하지 않는다.

- 단일 실행본을 만들려면 압축 해제한 폴더에서 Node 24로 node qa84/standalone.cjs를 실행한다. DemonLord-B84.html SHA-256은 204c1c6e555a08942c8455407fe1ae33f331824797c8438a23a3e376eb1905e7이다.
- 원본 파일 검증은 sha256sum -c qa84/SHA256SUMS, 새 화면 검사는 node test-b84.cjs로 실행한다. GitHub의 B84.patch는 B83 기준 복원용이다. 전체 ZIP에 추가로 적용할 필요가 없다.
- 현행 14종 통과. 구판 비교 두 건은 B83과 동일 실패. Chrome 화면과 플레이 검증은 qa84/docs/TEST_PLAN.md 참조. 전투 수치와 저장 키는 유지했다.

ZIP SHA-256은 d6708c93b6bbb8b594f0532e16e8262fa56fa4f4a4c1fac53dc67ddd1831f5d7이다. ZIP을 새 폴더에 풀어 게임 파일 213개를 대조하고 test-b84와 test-app을 재실행했다. 단일 실행 파일 재생성 결과도 일치했다.
