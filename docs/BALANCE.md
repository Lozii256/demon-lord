# 현재 밸런스 기록과 변경 규칙

기준: v0.12.22 소스 46f4d35. 이 요약은 코드 확인값과 과거 실험의 구분을 위한 것이며 전체 140종 능력치의 복제본이 아니다. **실제 현재 계산은 아래 원본 모듈이며 유저 승인 없이 값을 변경하지 않는다.**

## 확인된 현재 규칙
| 항목 | 현재 소스에서 확인한 규칙 | 원본 |
|---|---|---|
| 데모 난이도 | 쉬움 30R / 보통 60R. 어려움 90R 계산 모드는 남아 있으나 데모에서 기존 hard 저장을 백업하고 보통으로 이동 | king/march.mjs, king/ui.mjs |
| 시작 | PC/모바일 공통 주사위 모드, 아군 4명, 행동력 5, 골드 5, 권능 0 | king/ui.mjs diceRun, king/run.mjs fresh |
| 첫 굴림 분류 | 병사 40%, 유물 전용 6%, 골드 14%, 꽝 40%; 병사·유물 선택 가능 결과는 병사 분류 | king/dice.mjs initialFaces/basePrize |
| 꽝 보정 | 확정 꽝마다 다음 병사 분류 +10%p, 최대 +40%p; 꽝 분류에서 차감. 보상 확정 시 초기화, 웨이브 간 유지. 재굴림/유물 별도 | king/dice.mjs summonBonus/summonChance/settleDice, king/dice.test.mjs |
| 꽝 권능 | 확정 꽝마다 +5% | king/dice.mjs settleDice |
| 마왕의 손 | 관문 +10%, 일반 10단위 보스 +15%, 지역 마지막 +25%; 쉬움 20/30R +50%p가 우선, 합산 없음, 100% 상한 / wave 1회 | king/hand.mjs gateCharge |
| 시전 차단 | 쉬움 20R 40%, 쉬움 그 외 10%, 보통 40% 최대 HP 피해 표시; 해당 실제 판정은 battle.mjs에서 확인 | king/hand.mjs breakDamage/choices, battle.mjs |
| 손 선택 | 보통 귀환 최대 3명/HP 100%, 쉬움 최대 2명/HP 75%; 수호 최대 HP 25% 보호막, 광폭 3초 공속 +100%, 아끼기 게이지 유지 | king/hand.mjs |
| 유물 | 31종, 최대 5개 보유, 중복 판매, 만석 교체/판매; 등급별 판매 2/4/7/12, 가격 8/14/24/38 골드 | king/dice-relics.mjs |
| 종족 | 해골, 다크엘프, 사제, 뱀파이어, 데몬 | king/roster.mjs, king/lineage.mjs |
| 종족 지원 | 다른 종족 최대 인원 2명 이상 +1% / 4명 이상 +8% 공격·체력, 최대 한 종족 지원 적용. 4인 이상 해골 HP +10%, 다크엘프 공격 +16%, 사제 HP +8% | battle.mjs formation |
| 데몬 기본 공격 | 주사위/portal 모드에서 공격력 ×0.75; 예전 문서의 −7%/−35%와 다름 | battle.mjs formation |
| 종족 기술 | 깃발 있으면 2~3명에서 4인 기술, 4~5명에서 6인 기술, 실제 출전 인원 수치는 그대로 | king/lineage.mjs skillTier |
| 뱀파이어 혈폭 | 누적 흡혈 최대 체력 8% 도달 후 평타, 4인 공격 90%/6인 110%, 피해 30% 흡혈, 6인 주변 아군 HP 2% 치유 | king/lineage.mjs, battle.mjs |
| 초반 적 편성 | 1~2R 최소 5명, 3~5R 최소 6명, 6~9R 최소 7명, 지휘관 포함; 조정된 일반병 전력 분배 | king/run.mjs frontline |
| 병사 전직 | 5종족 × 4등급 × 7개 전직 상태 = 140종; 신화 별도. 이름/외형은 ROSTER_01219.md | king/roster.mjs, king/pixels.mjs, king/roster-art.test.mjs |

## 언제나 원본 확인
- 병사 능력치/공격/방어/성장: king/roster.mjs, campaign.mjs, battle.mjs, king/run.mjs, king/skills.mjs
- 각인·전수·숙련: king/imprint.mjs, king/mark-effects.mjs, king/mastery.mjs, king/run.mjs
- 주사위 족보/등급/유물: king/dice.mjs, king/dice-relics.mjs, king/dice-grid.mjs
- 보스/곡선/행동력·하트·골드: king/raids.mjs, king/march.mjs, king/run.mjs, king/hand.mjs
- 표시된 설명과 기능이 불일치하면 요청 없는 수치 수정 금지. 문서 차이인지 버그인지 구분하여 이관한다.

## 설계 및 실험 가드
- 단순 단일 종족 정답화를 피하고, 단일/혼합/다등급/역할 조합을 같은 조건에서 비교한다.
- 보통 60R 난이도는 첫 도전, 일반, 숙련을 구분해 가설을 검증한다. 이전 0.12.x 목표(첫 5~15%, 일반 35~45%, 숙련 70~80%)는 사용자가 변경하지 않았는지 확인하고 실제 사람 승률과 자동 봇 결과를 동일시하지 않는다.
- 유닛·시너지 균형 실험은 가능하면 각 5종족 6인 전략 및 10가지 4+4 조합을 동일 100개 이상 시드/정책/조건에서 비교한다. 작은 표본은 탐색으로 표시; 불리한 결과도 기록.
- 기존 BALANCE_012*.md/.csv, docs/validation, DEV_PROGRESS.md는 과거 실험이므로 현 버전 결과로 옮겨 적지 않는다.

## 변경 기록 양식 (밸런스 수정 시 추가)
`REQ-ID / 기준 SHA / 변경 파일·함수·값·단위 / 이전→이후 / 보호 항목 / 실험 정책·난이도·시드·시행 수 / 승률·탈락·성장·시너지 격차 / 실패·한계 / 승인 상태`
초기 설정에서 수치 변경 및 새 시뮬레이션 없음.
