import {chromium} from 'playwright-core'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as R from './run.mjs'
import {formation} from '../battle.mjs'
const br=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
const html=readFileSync('play-preview.html','utf8'),key='demon-lord-099-preview'
const errors=[],shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
const state=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).s,key)
const left=async(p,sel)=>{const r=await p.locator(sel).boundingBox();assert(r);return r}
try{
 let initial
 for(let seed=1;seed<200;seed++){
  const s=R.fresh(seed,null,0,'normal')
  if(R.draw(s)&&s.offer?.[0].g===0&&!s.twin&&!R.progressReady(s,R.estimate(s,s.army[0].id,s.offer[0].id,false))){initial=s;break}
 }
 assert(initial)
 for(const [width,height] of [[1600,900],[1280,720]]){
  const p=await br.newPage({viewport:{width,height}})
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
  await p.goto('http://localhost:3150/')
  const s=R.fresh(initial.seed,null,0,'normal'), u=s.army[0]
  const load=async run=>{await p.evaluate(({key,run})=>localStorage.setItem(key,JSON.stringify({s:run,opt:{fx:false,speed:3,sound:false}})),{key,run});await p.reload()}
  const actor='#field .actor[data-soldier="'+u.id+'"]'
  await load(s)
  const pre=await state(p)
  await p.locator(actor).hover()
  const pop=p.locator('#hoverStats'),f=await left(p,'#field'),stats=formation(s).find(x=>x.id===u.id)
  await pop.waitFor()
  assert.equal(await pop.locator(':scope > strong').innerText(),u.title)
  assert.deepEqual(await pop.locator('span b').allTextContents(),[String(stats.hp),String(stats.atk),String(stats.def),+stats.interval.toFixed(2)+'초'])
  assert.equal(await p.locator('#skillGuide').count(),0)
  assert.equal(await p.locator(actor+' .actorLabel').evaluate(e=>getComputedStyle(e).visibility),'hidden')
  const ph=await pop.boundingBox()
  assert(ph.x>=f.x-1&&ph.y>=f.y-1&&ph.x+ph.width<=f.x+f.width+1&&ph.y+ph.height<=f.y+f.height+1)
  if(shots)await p.screenshot({path:shots+'/hover-'+width+'.png'})
  await p.mouse.move(5,5);assert.equal(await pop.count(),0)
  await p.locator('#party button[data-soldier="'+u.id+'"]').hover();await pop.waitFor()
  await p.locator(actor).click()
  assert.equal(await pop.count(),0)
  assert.equal(await p.locator('#quick').count(),1)
  assert.match(await p.locator('#skillGuide').innerText(),/보유 스킬/)
  assert.deepEqual(await state(p),pre)
  await load(initial)
  const before=await state(p), card=before.offer[0],target=before.army[0]
  const next=R.estimate(before,target.id,card.id,false)
  const a=await left(p,actor),c=await left(p,'[data-pick="0"]')
  await p.mouse.move(c.x+c.width/2,c.y+c.height/2);await p.mouse.down()
  await p.mouse.move(a.x+a.width/2,a.y+a.height/2,{steps:8})
  const tip=p.locator('#carry .dragCompact')
  await tip.waitFor()
  assert.equal(await pop.count(),0)
  assert.equal(await p.locator('#carry .xpBlock').count(),0)
  assert.equal(await p.locator('#carry .carryMarks').count(),0)
  assert.match(await tip.innerText(),/LV .* → /)
  const actual=await tip.locator('.dragStats>div').allInnerTexts()
  assert.equal(actual.length,3)
  const after=formation({...before,army:before.army.map(v=>v.id===target.id?next:v)}).find(x=>x.id===target.id)
  for(const [i,k] of ['max','atk','def'].entries())assert(actual[i].includes(String(after[k])))
  const box=await tip.boundingBox(),rail=await left(p,'#party')
  assert(box.width<=260*width/1600&&box.y+box.height<=rail.y+1)
  if(shots)await p.screenshot({path:shots+'/drag-'+width+'.png'})
  await p.mouse.up()
  await p.waitForFunction(({key,id,abs,xp})=>{const a=JSON.parse(localStorage.getItem(key)).s.army.find(u=>u.id===id);return a.abs===abs&&a.xp===xp},{key,id:target.id,abs:next.abs,xp:next.xp})
  assert.equal(await p.locator('#carry').count(),0)
  console.log(JSON.stringify({width,height,hover:ph,drag:box,stats:actual,level:[target.abs,next.abs],errors:errors.length}))
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await br.close()}
