// node tools/research27/lab.mjs ../work27/base ../work27/research 8
// Isolated v26 round fixtures. No writes to either source tree.
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,readdirSync,copyFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const base=resolve(process.argv[2]), out=resolve(process.argv[3]), count=Number(process.argv[4]||8)
mkdirSync(out,{recursive:true})
const dir=mkdtempSync(join(out,'engine-'))
for(const d of ['','king']){
 mkdirSync(join(dir,d),{recursive:true})
 for(const f of readdirSync(join(base,d)))if(f.endsWith('.mjs'))copyFileSync(join(base,d,f),join(dir,d,f))
}
function insert(file,anchor,after){
 const path=join(dir,file+'.mjs'),src=readFileSync(path,'utf8')
 assert.equal(src.split(anchor).length,2,anchor)
 writeFileSync(path,src.replace(anchor,()=>anchor+after))
}
const hand=(...a)=>insert('king/hand',...a), battle=(...a)=>insert('battle',...a)
hand('const ordinary=foes.filter(regularFoe)',`
   const solo=s.variant==='boss' && foes.length===1 && foes[0]===commander && !ordinary.length
   if(solo && key==='break'){
    const hp=afterBreak(s,commander,decision.casting)
    for(const u of own){
     if(research==='residue'){u.labPower=t+60;u.labMul=1.06}
     if(research==='judgment' && hp>0 && hp<=commander.max*.30){u.labPower=t+80;u.labMul=1.12}
     if(research==='warp')u.labWarp=t+60
     if(research==='dominate'){u.labDom=t+60;u.labCap=Math.floor(u.max*.08)}
    }
   }`)
hand("emit('귀환',u,u,u.hp)",`
     if(solo && research==='roar')u.labRoar=t+80`)
hand('const value=Math.ceil(u.max*.25)',`
     if(s.preset)u.shield+=Math.ceil(u.max*.15)
     if(solo && research==='burst')u.labBurst=true`)
hand('u.handWard=u.shield',`
     if(s.variant==='priority')u.handWard=value`)
battle('const research=s.diceMode&&s.handDecision?s.handResearch:null',`
  const lab={triggers:0,shield:0,empty:[]}`)
battle('if(a.handHaste>t&&a.cooldown>t)a.cooldown--',`
      if(a.labRoar>t&&a.cooldown>t){
        a.labCredit=(a.labCredit||0)+15
        if(a.labCredit>=100){a.labCredit-=100;a.cooldown--;lab.triggers++}
      }`)
battle("(research==='fury'&&a.handHaste>t?1.15:1) *",`
          (a.labNext?(lab.triggers++,a.labNext=false,1.25):1) *`)
battle('if(b.handRest>t)n*=.88',`
      if(a.labPower>t && b.side && n>0 && kind!=='마왕의 파멸'){n*=a.labMul;lab.triggers++}
      if(b.labWarp>t && n>0){n*=.92;lab.triggers++}`)
battle('b.handWard=Math.max(0,b.handWard-absorbed)',`
        if(!b.handWard){
          lab.empty.push([b.id,t])
          if(b.labBurst)b.labNext=true
        }`)
battle("if(kind==='마왕의 파멸')tally.baseDamage+=actual",`
        if(a.labDom>t && (kind==='평타'||kind==='저격')){
          const x=Math.min(a.labCap,Math.round(actual*.15))
          if(x>0){a.shield+=x;a.labCap-=x;lab.triggers++;lab.shield+=x}
        }`)
battle('...(tally?{studyReport:tally}:{}),','lab:{...lab,alive:live.filter(x=>!x.side).length},')
const load=(root,file)=>import(pathToFileURL(join(root,'king',file+'.mjs')))
const R=await load(dir,'run'),old=await load(base,'run'),{choose}=await load(dir,'hand')
const rows=[]
function measure(b){
 const team=b.stats.filter(u=>!u.side)
 const sum=k=>team.reduce((n,u)=>n+(u[k]||0),0)
 return {win:b.win,time:b.time,damage:sum('damage'),taken:sum('taken'),heal:sum('heal'),absorbed:sum('absorbed'),...b.lab}
}
function fixture(mode,seed,r,lv){
 const s=Object.assign(R.fresh(seed,null,0,mode),{diceMode:true,hand:100,r:r-1,phase:'result',handUnlocked:true})
 s.army.forEach(u=>u.lv=lv)
 R.frontline(s)
 assert(R.next(s))
 const b=R.start(s)
 const test=old.resumeBattle(structuredClone(s),false)
 assert.deepEqual(test.stats,b.stats)
 return {s,b,seed,mode,r,lv}
}
function pair(f,id,c,key,variant='boss',other=key){
 const {s,b,...meta}=f
 function run(action,flag){
  const x=structuredClone(s)
  if(id!=='choice'){x.handResearch=id;x.nodes.push('study-'+id)}
  if(variant==='priority')x.preset=true
  if(flag)x.variant=variant
  // B and C both expose guard when a soldier has fallen. Resolve identical
  // actions once; extra navigation in C cannot change a paused fight.
  assert(choose(x,action==='guard'&&c.dead?{...c,dead:0}:c,action))
  assert.equal(x.hand,0)
  const result=R.resumeBattle(x,false)
  if(!flag&&!x.preset)assert.deepEqual(old.resumeBattle(x,false).stats,result.stats)
  return measure(result)
 }
 rows.push({...meta,id,variant,at:c.at,dead:c.dead,casting:c.casting,window:c===b.crisis?'actual':'injected',key,other,before:run(key,false),after:run(other,true)})
}
for(const mode of ['easy','normal'])for(let seed=1;seed<=count;seed++){
 for(const [r,lv] of [[10,1],[10,3],[20,2]]){
  const f=fixture(mode,seed,r,lv),{b,s}=f,c=b.crisis
  assert.equal(s.enemy.length,1)
  if(!c)continue
  for(const id of ['residue','warp','dominate','judgment'])pair(f,id,c,'break')
  if(!c.dead)pair(f,'burst',c,'guard')
  const frames=b.frames
  const own=u=>s.army.some(a=>a.id===u.id)
  const alive=units=>units.filter(own).length
  const total=alive(frames[0].units)
  function locate(predicate){
   const at=frames.findIndex(({units},i)=>i>c.at+1 && i<frames.length-2 && alive(units)>0 && predicate(units))
   if(at>=0)return {at,casting:false,dead:total-alive(frames[at].units)}
  }
  const low=locate(units=>units.some(u=>!own(u)&&u.hp>0&&u.hp<=u.max*.30))
  if(low)pair(f,'judgment',low,'break')
  const dead=locate(units=>alive(units)<total)
  if(dead){
   pair(f,'roar',dead,'raise')
   pair(f,'choice',dead,'raise','BC','guard')
  }
 }
 for(const r of [5,9,18]){
  const f=fixture(mode,seed,r,1),c=f.b.crisis
  if(!c)continue
  if(c.dead)pair(f,'choice',c,'raise','BC','guard')
  if(seed===1){
   for(const id of ['residue','warp','dominate','judgment',c.dead?'roar':'burst']){
    pair(f,id,c,id==='roar'?'raise':id==='burst'?'guard':'break')
    const row=rows.at(-1)
    row.variant='ordinary'
    assert.deepEqual(row.before,row.after)
   }
  }
  const guard=c.dead?{at:22,casting:false,dead:0}:c
  for(const id of ['burst','bond'])pair(f,id,guard,'guard','priority')
 }
}
writeFileSync(join(out,'pairs.jsonl'),rows.map(x=>JSON.stringify(x)).join('\n')+'\n')
const report={}
for(const x of rows){
 const key=[x.variant,x.id,x.window,x.mode].join('/')
 const a=report[key]??={n:0,active:0,wonA:0,wonB:0,improved:0,worse:0,wardChanged:0,damage:0,taken:0,heal:0,absorbed:0,alive:0,time:0}
 const {before:b,after:c}=x
 a.n++
 a.active+=+(c.triggers>0)
 a.wonA+=+b.win;a.wonB+=+c.win
 a.improved+=+(!b.win&&c.win);a.worse+=+(b.win&&!c.win)
 a.wardChanged+=+(JSON.stringify(b.empty)!==JSON.stringify(c.empty))
 for(const k of ['damage','taken','heal','absorbed','alive','time'])a[k]+=c[k]-b[k]
}
console.log(rows.length,report)
writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2)+'\n')
