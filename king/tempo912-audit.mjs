// Compare identical no-node play policies, including timing, growth and spending.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const [root='.',count='4',first='7101',mode='normal',policy='all']=process.argv.slice(2)
const load=path=>import(pathToFileURL(resolve(root,path)))
const {simulate}=await load('king/simulate.mjs')
const R=await load('king/run.mjs')
const M=await load('king/mastery.mjs')
const {priceFor}=await load('king/expedition.mjs')
const configs=policy==='all'?mode==='easy'?[[8,'even'],[8,'summon']]:[[6,'summon'],[8,'summon'],[8,'even'],[8,'guard'],[8,'arcane'],[8,'blood']]:policy==='shop' ? [[8,'shop']]:[[8,policy]]
for(const [cap,style] of configs){
 for(let seed=+first;seed<+first+ +count;seed++){
  const waves=[];let startDraw=0,cards=0,feeds=0,upgradeOp=0,buys=0,spent=0,peak=0,snap,first2=null,first3=null,all3=null
  const s=simulate(seed,style,cap,s=>{
   const stars=s.army.map(a=>a.lv), ranks=s.army.map(M.rank)
   if(first2===null&&stars.some(x=>x>1))first2=s.r
   if(first3===null&&stars.some(x=>x===3))first3=s.r
   if(all3===null&&stars.length===cap&&stars.every(x=>x===3))all3=s.r
   peak=Math.max(peak,...s.army.map(a=>a.g))
   snap={r:s.r,draws:s.draw-startDraw,cards,feeds,upgradeOp,buys,spent,stars,ranks,trainable:s.army.filter(a=>M.canTrain(s,a)).length,mp:s.mp,life:s.life}
  },mode,false,0,0,{
   prepare(s){
    startDraw=s.draw;cards=feeds=upgradeOp=buys=spent=0
    // Existing shop route buys in early waves. Additional optional late investment
    // is identical in both versions, using real stock and price.
    if(style==='shop'&&s.r>=(mode==='easy'?21:41)){
     const choice=['charm','bell','feather','lantern','silence','drum','salve'].find(id=>s.shop.includes(id)&&s.mp>=priceFor(s,id)&&!s.fieldBuffs.includes(id))
     if(choice){const price=priceFor(s,choice);if(R.equip(s,s.shop.indexOf(choice))){buys++;spent+=price}}
    }
   },
   card(s,kind,target){
    cards++;if(kind==='feed'){feeds++;const next=R.estimate(s,target.id,s.offer[0].id,true);if(next&&R.progressReady(s,next))upgradeOp++}
   },
   result(b){waves.push({...snap,win:b.win,time:b.time,dead:b.stats.filter(x=>!x.side&&x.down).length})}
  })
  console.log(JSON.stringify({mode,cap,style,seed,clear:s.r===R.limit(s)&&s.history.at(-1).win,end:s.r,peak,first2,first3,all3,draw:s.draw,mp:s.mp,life:s.life,fieldBuffs:s.fieldBuffs.length,waves}))
 }
}
