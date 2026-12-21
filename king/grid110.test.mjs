import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await b.newPage(),errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.clock.install()
await p.setContent('<div id="tray" style="width:340px"></div>')
const script=readFileSync(new URL('dice-grid.mjs',import.meta.url),'utf8').replaceAll('export ','')
await p.addScriptTag({content:script+`
window.notes=[]
const freq=AudioParam.prototype.setValueAtTime
AudioParam.prototype.setValueAtTime=function(n,t){if(n>1)notes.push(n);return freq.call(this,n,t)}
window.view=mountDice(document.querySelector('#tray'),()=>({sound:true,sfx:20}))
window.roll=(faces)=>{window.notes=[];window.done=0;view.play(faces,1,()=>window.done++)}
window.cubes=()=>Array.from(document.getElementById('tray').shadowRoot.querySelectorAll('.die-cube'))
`})
const tick=ms=>p.clock.runFor(ms)
for(const last of [0,5]){
 await p.evaluate(last=>roll([0,1,2,3,4,last]),last)
 await tick(1120)
 assert.ok(await p.evaluate(()=>cubes()[4].classList.contains('die-landed')&&cubes().every(e=>!e.style.boxShadow)&&!notes.includes(440)))
 await tick(420)
 assert.equal(await p.evaluate(()=>cubes().filter(e=>e.classList.contains('die-matched')).length),last?6:2)
 assert.ok(await p.evaluate(last=>last?[440,659.25,1046.5].every(n=>notes.includes(n)):notes.includes(150),last))
}
for(const faces of [[0,0,0,0,4,3],[0,1,1,0,0,2],[0,0,0,2,3,4]]){
 await p.evaluate(f=>roll(f),faces)
 await tick(1320)
 assert.equal(await p.evaluate(()=>cubes()[5].classList.contains('die-tension')),faces[3]!==2)
 const count=await p.evaluate(()=>{view.skip();return notes.length})
 await tick(1200)
 assert.ok(await p.evaluate(n=>done===1&&notes.length===n&&cubes().every(x=>!x.classList.contains('die-rolling')),count))
}
assert.deepEqual(errors,[])
console.log('Grid: prefix, miss oscillator, chord, tension, skip passed')
}finally{await b.close()}
