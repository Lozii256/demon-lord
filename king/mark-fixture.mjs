import {fresh,stage} from './run.mjs'
import {encounter} from '../campaign.mjs'
import {dress} from './roster.mjs'

// Force one fully trained rare to isolate a combination. Not a draw-rate sample.
export function markFixture(r,i,ids){
  const s=fresh(11,{},0,'normal')
  s.r=r
  s.enemy=encounter(s)
  stage(s)
  s.army[i]=dress({...s.army[i],origin:i,g:2,abs:31,el:0,mark:ids[0],
    transfers:ids.slice(1),markLevels:Object.fromEntries(ids.map(id=>[id,3]))},i?4:5)
  return s
}
