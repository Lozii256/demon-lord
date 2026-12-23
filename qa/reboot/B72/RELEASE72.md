# B72 마법사 VFX · 2026-12-23 KST
기준 B70 QA fdaea264b1dc99dba9d50edebc1f8ad1665ba71f. 독립 개발판. 공개판 변경 없음.
DemonLord-B72.html SHA256 9FEE74D5332AD3DE5CB2093CFA992CD16F67302FB132FEE5ECEF5963B2AF559F

## 구현 및 검증
- B71 Kenney Particle Pack 1.1 (CC0 1.0) 텍스처 6종 확보. 원본 Git 객체 SHA 대조. 무손실 WebP 축소본과 5색 캐시 사용. 출처 https://github.com/Calinou/kenney-particle-pack/tree/ab7086639ee73be31abd87feb21bf1402d4e8144/addons/kenney_particle_pack
- B72 마법사 1·2번 탄환, 3번 공간 절단, 4번 심연 붕괴, 500배 이상 피니시 블랙홀. 첫 시안에서 중심부가 적을 가려 높이를 올리고 반경 축소. 기존 공격 시점과 타격 판정 유지. 회전 및 입자 표현은 동작 줄이기 시 생략.
- dist 변경 파일은 fx.js, index.html. engine.js, app.js, 사운드 유지. B70과 시드 1~30 × 10스테이지 × 마법사 4자리, 자동 전투 1,200쌍의 전체 결과 및 직렬화 일치. 실제 유저 플레이 자료 아님.
- Edge 1280×720 가상시간과 메모리 저장소 사용. 4자리 × 1·2·4배속 12건, 500배 강제 연출 1건, 음소거 및 동작 줄이기 강제 1건. 전부 결과창 도달, 수집 오류 0. 동작 줄이기 테스트에서 처음에는 별도 모듈 한 곳에만 조건이 적용되어 검사 코드를 수정해 재검증.
- 무음 확대 비교판은 마법 전용 그리기 함수를 같은 위치와 공통 시간축에서 구동. 4모드 × 4시점의 양쪽 캔버스 출력 확인, 30개 색상 캐시 생성 확인. 실제 전투 시간은 게임에서 확인. Node 시각 효과 96조합, 대검 36시점, 음향 128조건, 휴대판 5장착 및 재로드, 이미지 참조 118건 통과. 실기 GPU별 FPS 미검증.
- 준비 파일 DemonLord-B72.html, DemonLord-B72-Compare.html, DemonLord-B72-Preview.png, DemonLord-B72-Source.zip. GitHub에는 QA 기록만 보관.
