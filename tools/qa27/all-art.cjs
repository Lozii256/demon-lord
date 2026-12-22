// CHROME=/path/to/chrome node tools/qa27/all-art.cjs dist/*.html /path/to/reference.html OUT
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const {createHash}=require('node:crypto')
const fs=require('node:fs'),assert=require('node:assert/strict')
const [file,reference,out]=process.argv.slice(2)
const hash=x=>createHash('sha256').update(x).digest('hex')
;(async()=>{
 fs.mkdirSync(out,{recursive:true})
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
 const errors=[]
 try {
  async function load(src){
   const page=await b.newPage({viewport:{width:1400,height:960}})
   page.on('pageerror',e=>errors.push(e.message.slice(0,160)))
   await page.goto(pathToFileURL(src).href)
   await page.waitForSelector('#go')
   return page
  }
  async function foes(page){
   return page.evaluate(async()=>{
    const {pixel}=await import('dl/king/pixels.mjs')
    return Array.from({length:21*9},(_,n)=>pixel(73+Math.floor(n/9),n%9))
   })
  }
  const old=await load(reference), baseline=await foes(old)
  await old.close()
  const page=await load(file), current=await foes(page)
  assert.equal(current.length,189)
  current.forEach((src,i)=>assert(src===baseline[i],'enemy '+(73+Math.floor(i/9))+' pose '+i))
  const {rows,stats}=await page.evaluate(async()=>{
   const {skin,pixel}=await import('dl/king/pixels.mjs')
   const {dress,branches,myth,families}=await import('dl/king/roster.mjs')
   const {tiers}=await import('dl/legion.mjs')
   const rows=[],idle=new Set(),attack=new Set(),ids=new Set(),baseIdle=new Set(),baseAttack=new Set()
   let frames=0
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=48
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   async function check(u){
    for(const variant of [null,0,1]){
     const id=skin(variant==null?u:u.g===4?dress(u,variant===0?1:3):{...u,paths:[0,0,variant]})
     ids.add(id)
     for(let n=0;n<=8;n++){
      const img=new Image()
      img.src=pixel(id,n)
      await img.decode()
      if(img.naturalWidth!==48||img.naturalHeight!==48)throw Error('bad size '+id+' '+n+' '+img.naturalWidth)
      ctx.clearRect(0,0,48,48)
      ctx.drawImage(img,0,0)
      const rgba=new Uint32Array(ctx.getImageData(0,0,48,48).data.buffer)
      if(!rgba.some(x=>x>>>24))throw Error('empty '+id+' '+n)
      frames++
      if(n===0||n===5){
       const seen=n===0?idle:attack
       if(seen.has(img.src))throw Error('duplicate '+id+' '+n)
       seen.add(img.src)
       if(variant==null)(n===0?baseIdle:baseAttack).add(img.src)
      }
     }
    }
    return {name:u.title,src:pixel(skin(u),0)}
   }
   for(let origin=0;origin<5;origin++)for(let g=0;g<4;g++){
    const first=dress({origin,g}),second=branches(first),units=[]
    for(const u of [first,...second,...second.flatMap(branches)])units.push(await check(u))
    rows.push({family:families[origin],grade:tiers[g],g,units})
   }
   const units=[]
   for(const origin of myth)units.push(await check(dress({origin,g:4})))
   rows.push({family:'신화',grade:'고유 외형',g:4,units})
   return {rows,stats:{frames,ids:ids.size,baseIdle:baseIdle.size,baseAttack:baseAttack.size,idle:idle.size,attack:attack.size}}
  })
  assert.deepEqual(stats,{frames:3861,ids:429,baseIdle:143,baseAttack:143,idle:429,attack:429})
  const board=await b.newPage({viewport:{width:1400,height:960}})
  const colors=['#e8e8ee','#7edfb3','#88c7ff','#ffd484','#f8a8f6']
  await board.setContent(`<!doctype html><html lang="ko"><meta charset="utf-8"><style>
  *{box-sizing:border-box}body{margin:0;padding:32px 35px;color:#f0f4fb;background:#101724;font:16px sans-serif}
  header,section{display:grid;grid-template-columns:154px repeat(7,168px);text-align:center;align-items:center}
  section{height:128px;border-bottom:1px solid #323d58;background:#182234}
  section:nth-of-type(even){background:#151e2e}section:nth-of-type(4n+1){border-top:2px solid #6a7998}
  h1{font-size:30px;margin:0 0 18px}h1 span{float:right;font-size:17px;color:#bfd1f3;line-height:40px}
  header{background:#2f3f5c;font-size:17px;height:46px}div{display:grid;justify-items:center;align-content:center}
  b{font-size:20px}small{font-weight:bold;font-size:16px;margin-top:6px}
  img{width:96px;height:96px;image-rendering:pixelated}
  .myth{grid-template-columns:154px repeat(3,392px);height:146px;background:#2c203b}
  </style><h1>나쁜 용사, 착한 마왕　 ·　아군 도감<span>5종족　 /　143종　 /　48 × 48 px</span></h1>
  <header>${['종족 · 등급','1성','2성 A','2성 B','3성 A1','3성 A2','3성 B1','3성 B2'].map(x=>'<div>'+x+'</div>').join('')}</header>
  ${rows.map(r=>'<section class="'+(r.g===4?'myth':'')+'"><div><b>'+r.family+'</b><small style="color:'+colors[r.g]+'">'+r.grade+'</small></div>'+r.units.map(u=>'<div><img src="'+u.src+'"><span>'+u.name+'</span></div>').join('')+'</section>').join('')}`)
  await board.evaluate(()=>Promise.all([...document.images].map(x=>x.decode())))
  assert.equal(await board.locator('img').count(),143)
  assert.equal(await board.evaluate(()=>[...document.querySelectorAll('span')].filter(x=>x.parentElement.tagName==='DIV'&&x.offsetWidth>x.parentElement.offsetWidth).length),0)
  await board.screenshot({path:out+'/DemonLord-Allies.png',fullPage:true})
  assert.deepEqual(errors,[])
  const report={candidate:hash(fs.readFileSync(file)),reference:hash(fs.readFileSync(reference)),browser:b.version(),...stats,enemyFramesMatched:current.length,errors}
  fs.writeFileSync(out+'/all-art.json',JSON.stringify(report,null,2)+'\n')
  console.log(report)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
