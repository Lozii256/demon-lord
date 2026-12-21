import * as R from './run.mjs'
import * as M from './mastery.mjs'
import { growthOptions } from './opportunities.mjs'
export const batchLimit=3

// Decide from the currently visible offer only. Never consult the hidden twin.
export function batchDecision(s,id) {
  const card=s.offer?.[0], a=R.get(s,id)
  if(!card||!a||s.pending||s.phase!=='prep')return '후보 또는 강화 대상 확인'
  if(card.id!==-10||s.secondEntrance)return '두 번째 문 직접 선택'
  if(card.g!==0)return '고급 이상 직접 선택'
  if((s.watch||[]).includes(card.mark))return '관심 각인'
  const next=R.estimate(s,id,card.id,false)
  if(!next||!M.canTrain(s,a)||R.ready(card)||R.progressReady(s,next))return '진화·특화 또는 강화 한도 확인'
  if(growthOptions(s,card).stack||s.army.some(u=>R.trainingGain(s,card,u).match))return '동일 각인 강화 기회'
  if(card.origin!==a.origin&&s.army.some(u=>u.origin===card.origin&&M.canTrain(s,u)))return '다른 병사 동족 보너스'
  return null
}
