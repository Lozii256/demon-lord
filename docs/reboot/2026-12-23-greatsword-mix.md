# 리부트 v0.21 B63 · 데몬 광전사 대검 독립 청음 시안

2026-12-23 KST. 기준 10f6de451ab553d0321fa0ba69110ee3cf3381bc, QA 브랜치 codex/reboot-qa-20261223-greatsword-mix. 대검 타격음의 전후 비교를 위해 제작한 별도 오디오 시안이다. B63 코드, 전투 규칙, 저장, 게임 빌드 및 공개 데모는 수정하지 않았다. 최종 채택과 게임 내 실제 재생 검증은 보류 상태다.

| 요구사항 | 상태 | 증거 |
|---|---|---|
| REQ-20261223-E01 | 검증 완료 | 배포처의 상업적 이용 및 변경 허용 CC0 표기, 효과음 18개, 원본 해시·파일명 대응표 |
| REQ-20261223-E02 | 시안 제작 완료 | 기존 합성음이 들어가지 않은 A 강철 파쇄, B 지옥 강타를 각 4.8초로 제작 |
| REQ-20261223-E03 | 청음 검증 완료 | 비교 WAV·MP3 14.4초, 개별 타격 파일 14개, 3종 × 5구간을 지원하는 오프라인 청음기 |

## 청음 순서

- 0.0~4.8초 · 기존 B63. 직전 비교 WAV의 뒤쪽 B63 스테레오 구간을 그대로 추출했다.
- 4.8~9.6초 · A 강철 파쇄. 휘두르는 소리와 철판, 검, 타격음의 선명한 충돌과 쇳소리 여운을 강조했다.
- 9.6~14.4초 · B 지옥 강타. 타격 순간의 파열과 낮은 폭발음이 결정타 뒤에 길게 남도록 구성했다.

각 구간은 연타 4회, 치명타, 강타, 결정타 순서다. 충격 기준은 시작 후 180, 252, 324, 396, 1070, 2100, 3450ms다. 각 음원의 휘두르기와 최대 진폭 시점은 다르다. 강타와 결정타의 소리가 미리 시작되므로 추후 게임에 넣을 때 충격 예약 시각에서 선행 구간만큼 앞서 재생해야 한다. 반영 전 배속 및 건너뛰기의 잘림 여부를 다시 확인해야 한다.

## 청음과 검증

- 총괄이 선별·편집·믹스·비교 음원 출력을 맡았다. 에셋 조사, 청음기 제작과 독립 QA는 별도로 진행했다. 원본은 GitHub 배포 파일과 라이선스 기록을 확인했다. 직접 열리지 않은 원 게시물은 동봉 라이선스와 출처표를 이용했다.
- 세 구간은 48kHz 스테레오 PCM16, 각각 −20.8 LUFS이다. FFmpeg의 EBU R128 측정값 기준으로 B63 / A / B 순으로 트루 피크 −4.1 / −7.7 / −8.9 dBTP. 출력 초과 없음. WAV와 MP3 모두 14.4초 디코딩 및 청취 완료.
- 독립 검산 결과 기존 PCM 일치, 새 시안별 7개 개별 파일을 합산한 결과의 최대 오차는 16비트 정수 1이었다. 청음기는 Edge 헤드리스에서 15개 재생 조건과 반복·정지, 파형·가로 넘침을 확인했다. 페이지 오류 0건. 실제 사용 기기의 음색과 게임 체감은 미확인이다.
- 화면 자료는 B63 소스의 F-08.webp와 meadow.webp이다. 식별은 오프라인 플레이어에 한정된다. 게임을 새로 배포하지 않았다. 독립 오디오 작업에는 본편 전용 check-handoff.mjs가 없다.

## 파일과 재현

- 개별 WAV는 B63.wav, A-Steel.wav, B-Inferno.wav이다. stems/ 파일의 번호 1~4는 연타, 5는 치명타, 6은 강타, 7은 결정타다. 음원 시작에서 충격 기준까지의 선행 시간은 각각 125, 0, 0, 0, 183, 382, 382ms다.
- assets/에 실제 사용한 18개 원본만 넣었다. CREDITS.md, origins.json, files.json은 출처와 검증 근거다.
- Python 3 및 FFmpeg가 있는 별도 복사본에서 python mix.py, python compare.py를 순서대로 실행하면 청음본을 다시 만든다. metrics.json과 verify.json은 측정 결과다. 청음기를 다시 만들 때는 python player64.py "DemonLord-B63-Source.zip"으로 기존 게임 소스 ZIP의 실제 경로를 지정한다. 제공된 완성 HTML은 오프라인에서 바로 열린다.
- 기존 B63 소스 ZIP SHA-256 C46402530DA2722710A6DD78CA1FD81A5B93ADE758998B151AD8381D7995D3C0
- 비교 WAV SHA-256 dd0ce19cae020d5693ef40978b6f2025f5d8f5e7677c4fe5f379f8306323eaa5
- 비교 MP3 SHA-256 e303592037cb1ee32707fab3d01be369ef28176966f310a36205c580384ceebb
- 청음기 SHA-256 a9f88af4948b63c179147aebef9c9758e72d2bd0d21cdcb380cda2dab30fac1f
- 청음 ZIP SHA-256 23914722327e73aa3f436b8c3d29c0522c4bef718bff84f3fc48f1c923403fc1

# 대검 청음 시안에 사용한 사운드

새 시안 두 가지에 이용한 외부 효과음은 합계 18개다. 모두 배포 기록에서 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)을 확인했다. 상업적 복제·편집·재배포가 허용된다. 이 표시는 아래의 개별 효과음에만 해당한다. 기존 게임 음향, 청음기의 배경 및 캐릭터 등 다른 자료의 권리는 별개다. 출처와 SHA-256은 프로젝트 내부 검증용으로 기록했다. 직접 접근이 제한된 원 게시 페이지는 배포본의 라이선스와 제공자 기록을 기준으로 대조했다.

| 배포 파일 | 저작자 | 팩 | 원본 파일명 | 
|---|---|---|---|
| [death.ogg](https://github.com/Lacaedemon/sparta/blob/c4358c9e968aa0e788a1721301a1f2b4bc793134/assets/sfx/death.ogg) | StarNinjas | 20 Sword Sound Effects | sword_clash.10.ogg |
| [explosionCrunch_000.ogg](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/assets/kenney/sci-fi-sounds/Audio/explosionCrunch_000.ogg) | Kenney | Sci-Fi Sounds | explosionCrunch_000.ogg |
| [explosionCrunch_001.ogg](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/assets/kenney/sci-fi-sounds/Audio/explosionCrunch_001.ogg) | Kenney | Sci-Fi Sounds | explosionCrunch_001.ogg |
| [hit.wav](https://github.com/Lacaedemon/sparta/blob/c4358c9e968aa0e788a1721301a1f2b4bc793134/assets/sfx/hit.wav) | AntumDeluge (J. Irwin) | Thwack Sounds | thwack-02.wav |
| [hit01.mp3.flac](https://github.com/Mcamento8/open-game-sfx-index/blob/34bbe8b525b5ceff3804915ea745532af11f6055/audio/oga-hits-punches/hits/hit01.mp3.flac) | Independent.nu / qubodup | 37 Hits/Punches | hit01.mp3 |
| [hit08.mp3.flac](https://github.com/Mcamento8/open-game-sfx-index/blob/34bbe8b525b5ceff3804915ea745532af11f6055/audio/oga-hits-punches/hits/hit08.mp3.flac) | Independent.nu / qubodup | 37 Hits/Punches | hit08.mp3 |
| [impactBell_heavy_001.ogg](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/assets/kenney/impact-sounds/Audio/impactBell_heavy_001.ogg) | Kenney | Impact Sounds | impactBell_heavy_001.ogg |
| [impactMining_001.ogg](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/assets/kenney/impact-sounds/Audio/impactMining_001.ogg) | Kenney | Impact Sounds | impactMining_001.ogg |
| [impactPlank_medium_003.ogg](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/assets/kenney/impact-sounds/Audio/impactPlank_medium_003.ogg) | Kenney | Impact Sounds | impactPlank_medium_003.ogg |
| [impactPlate_heavy_000.ogg](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/assets/kenney/impact-sounds/Audio/impactPlate_heavy_000.ogg) | Kenney | Impact Sounds | impactPlate_heavy_000.ogg |
| [impactPlate_heavy_004.ogg](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/assets/kenney/impact-sounds/Audio/impactPlate_heavy_004.ogg) | Kenney | Impact Sounds | impactPlate_heavy_004.ogg |
| [impactPunch_heavy_000.ogg](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/assets/kenney/impact-sounds/Audio/impactPunch_heavy_000.ogg) | Kenney | Impact Sounds | impactPunch_heavy_000.ogg |
| [impactPunch_heavy_003.ogg](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/assets/kenney/impact-sounds/Audio/impactPunch_heavy_003.ogg) | Kenney | Impact Sounds | impactPunch_heavy_003.ogg |
| [lowFrequency_explosion_000.ogg](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/assets/kenney/sci-fi-sounds/Audio/lowFrequency_explosion_000.ogg) | Kenney | Sci-Fi Sounds | lowFrequency_explosion_000.ogg |
| [lowFrequency_explosion_001.ogg](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/assets/kenney/sci-fi-sounds/Audio/lowFrequency_explosion_001.ogg) | Kenney | Sci-Fi Sounds | lowFrequency_explosion_001.ogg |
| [rout.wav](https://github.com/Lacaedemon/sparta/blob/c4358c9e968aa0e788a1721301a1f2b4bc793134/assets/sfx/rout.wav) | artisticdude | Swishes Sound Pack | swish-9.wav |
| [shoot.wav](https://github.com/Lacaedemon/sparta/blob/c4358c9e968aa0e788a1721301a1f2b4bc793134/assets/sfx/shoot.wav) | artisticdude | Swishes Sound Pack | swish-1.wav |
| [sword-swing-2.ogg](https://github.com/euuuuuuan/hollowmere-public/blob/c6660c636e8071d2e219894835475857b1c3c405/public/audio/sfx/sword-swing-2.ogg) | StarNinjas | 20 Sword Sound Effects | sword.5.ogg |

## 라이선스 확인처

- Kenney [Impact Sounds](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/LICENSES/kenney-impact-sounds-license.txt) 및 [Sci-Fi Sounds](https://github.com/GeorgeQLe/assets-sfx-combat/blob/9662dc1bed3b06ae753045915f9accfac044c7ce/LICENSES/kenney-sci-fi-sounds-license.txt) 동봉 라이선스
- [검 충돌·스윙·타격음 파일별 크레딧](https://github.com/Lacaedemon/sparta/blob/c4358c9e968aa0e788a1721301a1f2b4bc793134/assets/sfx/CREDITS.md)
- [sword.5.ogg 원본 대응표](https://github.com/euuuuuuan/hollowmere-public/blob/c6660c636e8071d2e219894835475857b1c3c405/public/audio/PROVENANCE.md) 및 [해시](https://github.com/euuuuuuan/hollowmere-public/blob/c6660c636e8071d2e219894835475857b1c3c405/CREDITS.md)
- [37 Hits/Punches 라이선스 기록](https://github.com/Mcamento8/open-game-sfx-index/blob/34bbe8b525b5ceff3804915ea745532af11f6055/ATTRIBUTION.md) 및 [원본 팩 목록](https://github.com/Mcamento8/open-game-sfx-index/blob/34bbe8b525b5ceff3804915ea745532af11f6055/SOURCES.md)

모든 배포 파일의 경로와 고정 커밋은 origins.json에, 원본 바이트의 검증값은 files.json에 있다. 재생 속도 조절, 구간 편집, 주파수 조정, 좌우 이동 및 잔향을 적용했다.
