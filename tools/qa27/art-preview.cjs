// Development-only contact sheet. Input is the unmodified standalone build.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),assert=require('node:assert/strict')
const [file,out]=process.argv.slice(2)
;(async()=>{
 fs.mkdirSync(out,{recursive:true})
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
 try{
 const p=await b.newPage({viewport:{width:1400,height:1010}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(file).href)
 await p.waitForSelector('#go')
 const data=await p.evaluate(async()=>{
  const {skin,pixel}=await import('dl/king/pixels.mjs')
  const {dress}=await import('dl/king/roster.mjs')
  const ids=[0,7,14,21,28],enemy=[73,74,82,76,81]
  const ally=ids.map((_,origin)=>dress({origin,g:0}))
  const source=async(id,n=0)=>{
    const img=new Image();img.src=pixel(id,n);await img.decode()
    return {id,n,w:img.naturalWidth,h:img.naturalHeight,src:img.src}
  }
  const rows=await Promise.all([ally.map(u=>skin(u)),ids,ids,enemy].map((row,i)=>Promise.all(row.map(id=>source(id,i===2?5:0)))))
  const poses=await Promise.all(ids.flatMap(id=>Array.from({length:9},(_,n)=>source(id,n))))
  return {rows,names:ally.map(u=>u.title),poses:poses.map(x=>[x.id,x.n,x.w,x.h])}
 })
 assert.equal(data.poses.length,45)
 assert(data.poses.every(x=>x[2]===48&&x[3]===48))
 const view=await b.newPage({viewport:{width:1400,height:1010}})
 const meadow='data:image/webp;base64,'+fs.readFileSync('king/art/meadow.webp').toString('base64')
 const html=`<!doctype html><html lang="ko"><meta charset="utf-8"><title>나쁜 용사, 착한 마왕 · 도트 비교</title>
 <style>
 *{box-sizing:border-box}body{background:#101524;color:#f4f3ea;font:18px sans-serif;margin:0;padding:34px 44px;width:1400px}
 h1{margin:0 0 22px;font-size:32px}header{display:flex;justify-content:space-between;align-items:baseline}header span{color:#b3bcd6}
 section{display:grid;grid-template-columns:202px repeat(5,1fr);align-items:center;text-align:center;border-bottom:1px solid #38415a;height:156px}
 .cols{height:44px;background:#202a40;font-weight:bold}.new{background:#163740}.new b{color:#7cf4cd}
 label{text-align:left;padding-left:22px}b{font-size:21px;display:block}small{color:#b8c6d9;line-height:2;font-size:15px}
 img{image-rendering:pixelated;display:block;margin:auto}.field{height:174px;display:flex;align-items:flex-end;padding:0 42px 16px;justify-content:space-around;background:url(${meadow}) center 78% /cover;border-radius:10px}
 .field img{margin:0;filter:drop-shadow(0 4px 1px #341b244a)}.enemy{transform:scaleX(-1)}.gap{width:120px}p{margin:18px 0 10px;color:#ffda8d}
 </style><header><h1>나쁜 용사, 착한 마왕　·　전투 도트 비교</h1><span>v0.12.27　 /　미적용 시안 01</span></header>
 <section class="cols"><span></span>${data.names.map(s=>'<span>'+s+'</span>').join('')}</section>
 ${data.rows.map((row,i)=>'<section class="'+(i===1||i===2?'new':'')+'"><label><b>'+['현재 아군','시안 · 대기','시안 · 공격','기존 적군'][i]+'</b><small>'+['원본 스프라이트','48 × 48 px','48 × 48 px','48 × 48 px'][i]+'</small></label>'+row.map(x=>'<img class="'+(i===3?'enemy':'')+'" width="'+(i===0?152:144)+'" src="'+x.src+'">').join('')+'</section>').join('')}
 <p>전장 크기 비교　·　왼쪽 아군 시안　 /　오른쪽 기존 적군</p>
 <div class="field">${[1,3].map(i=>data.rows[i].map(x=>'<img width="96" class="'+(i===3?'enemy':'')+'" src="'+x.src+'">').join('')).join('<div class="gap"></div>')}</div></html>`
 await view.setContent(html)
 await view.evaluate(()=>Promise.all([...document.images].map(x=>x.decode())))
 assert.deepEqual(errors,[])
 const report={names:data.names,rows:data.rows.map(row=>row.map(({src,...x})=>x)),poses:data.poses.length,errors}
 fs.writeFileSync(out+'/art.json',JSON.stringify(report,null,2)+'\n')
 await view.screenshot({path:out+'/DemonLord-Pixel-Preview.png',fullPage:true})
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
