# B83 · 원정 저장 보호와 전직 복구

2026-12-24 KST 개발판. 기준 B82 3bbbfd045d896c502a93370b1bc0c748c583a71d. B80 공개판 유지.

압축을 풀고 dist/index.html에서 시작한다. 공개 주소와 로컬 파일은 저장 공간을 공유하지 않는다. 기존 주소에서 실행될 경우 정상적인 저장은 이어지며 전직 카드가 손상된 완료 원정은 승리 및 공적 근거가 충분할 때만 복구한다. 읽을 수 없는 기록은 임의로 교체하지 않는다.

- 정상 저장 한 단계 백업과 손상 원문 보존, 저장 실패 재시도, 임시 플레이, 다른 탭 변경 감지.
- 현재 자동 검사 13종 성공. 구판 복원 대조 1,545건 일치. Chrome 5가지 시나리오 확인. 별도 구판 수치·목록 검사 2건은 B82와 동일한 실패.
- 압축본 루트에서 sha256sum -c qa83/SHA256SUMS 및 node test-repair83.cjs, node test-b83.cjs 실행. B83.patch는 B82 dist 기준이다.
- 상세 내역과 제한은 docs/PROJECT_STATE.md 및 docs/TEST_PLAN.md 참조.

DemonLord-B83.zip SHA256 `b64bd14bff51051a7cbcab25ba937c387d8b68f864f351e7d8b21cb2acc4d631`
