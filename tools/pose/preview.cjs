const fs=require('node:fs'),{chromium}=require('playwright-core')
;(async()=>{
 const {pixel,sizeFor}=await import('../../king/pixels.mjs'),{sample}=await import('../../king/choreo.mjs')
 const sheets=[1,2,4].map(f=>{
   const id=1000+f*28
   return {family:f,row:0,grade:0,idle:pixel(id),attack:pixel(id,5),idleScale:+sizeFor(id),attackScale:+sizeFor(id,5)}
 })
 const states=[1,4,5,7.3].map(time=>({...sample([{start:1,release:5,end:9,skill:true}],time),time}))
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
 try{
 const page=await browser.newPage()
 await page.addScriptTag({content:fs.readFileSync('king/puppet.mjs','utf8').replaceAll('export function ','function ')})
 const png=await page.evaluate(async({sheets,states})=>{
  const out=document.createElement('canvas');out.width=1120;out.height=748
  const c=out.getContext('2d')
  c.fillStyle='#10192b';c.fillRect(0,0,out.width,out.height)
  c.font='bold 23px "Noto Sans CJK KR"';c.fillStyle='#ffe0a0';c.fillText('전투 동작',25,50)
  c.textAlign='center'
  for(const [i,name] of ['대기','준비','발동','회수'].entries())c.fillText(name,256+i*244,50)
  for(const [j,sheet] of sheets.entries()){
   for(const key of ['idle','attack']){const img=new Image();img.src=sheet[key];await img.decode();sheet[key]=img}
   const el=document.createElement('div'),img=new Image();el.append(img)
   const actor=makePuppet(el,img,sheet,true)
   c.fillStyle='#bcd2ee';c.fillText(['궁수','사제','데몬'][j],73,194+j*222)
   for(const [i,s] of states.entries()){
    actor.draw({...s,walk:0,hurt:0,lean:0,phase:0,offset:0,aim:0,fx:true,ranged:j!==2,cast:j===1,bow:j===0})
    const x=256+i*244,y=82+j*222
    c.fillStyle='#20314c';c.beginPath();c.roundRect(x-117,y,234,210,12);c.fill()
    c.fillStyle='#0f1a30';c.beginPath();c.ellipse(x,y+184,53,9,0,0,7);c.fill()
    c.drawImage(el.querySelector('canvas'),x-108,y+34,el.querySelector('canvas').width*.75,156)
   }
  }
  return out.toDataURL()
 },{sheets,states})
 fs.writeFileSync(process.argv[2],Buffer.from(png.split(',')[1],'base64'))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
