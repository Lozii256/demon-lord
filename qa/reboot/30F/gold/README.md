# 30층 리부트 · 금장형 전투 UI와 첫 원정

2026-12-24 07시 20분 KST. codex/reboot-30f-gold-20261224 · 상위 0b1857c6debf17d7ff9e13ac6b9ce864d8d53332. 공식 버전 및 공개 데모 유지. 기준은 qa/reboot/30F/armor-hud/README.md에서 복원한 hud/game 사본이다. 저장소 루트의 다른 게임 소스를 덮어쓰지 않는다.

1. 새 폴더에 위 사본을 복구한다. 이미 전체 적용된 패치를 다시 적용하지 않는다.
2. armor-to-gold.zip을 그 폴더 안에 풀어 덮어쓴 뒤 이 경로의 title-ii.png를 dist/title-ii.png에 복사한다.
3. 같은 폴더에서 node qa86/standalone.cjs를 실행하면 DemonLord-30F.html을 만든다. 원화는 배포 보류 중인 개발판 전용이다. 네트워크가 필요 없다.
4. SHA256을 대조한다. 전체 소스와 차분 복구 양쪽 모두 같은 HTML을 재생성했다. 기존 엔진·오디오 파일은 바뀌지 않았다.

- armor-to-gold.zip 18e466cd7cb996e32d8de77e695288ac072fabe35e880382ebc7a3c37412668e
- title-ii.png a5533f071c55f1e796acc24ce12390747af4ed9f7a2f514c2efcc98979bf506e
- DemonLord-30F.html ece4aa0e211cc082e1cc8d58a116f490a5b12775f04111f0d54bc93aacfd186f

[QA 결과와 제한](QA.md) · [단독 행동 밸런스](BALANCE.md). 세부 요청 REQ-20261224-3001~3024 및 검증 자료는 압축 안의 docs/TASKS.md와 QA30을 확인한다. 일반 인수 검사는 통과했다. 음성 파일 저장이 차단되어 발동 음성은 비활성 상태이며 --release는 통과하지 않는다. 이 커밋은 개발 기록이다.
