// Render isolated cues from the actual mixer, independent of device output latency.
const fs=require('node:fs'),{chromium}=require('playwright-core')
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
  try{
    const p=await browser.newPage()
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addScriptTag({content:fs.readFileSync('king/sound.mjs','utf8').replace('export function mixer','function mixer')})
    const rate=48000
    const pcm=[]
    for(const cue of ['contactHit','contactHeavy','contactCrit','contactBlock']){
      const samples=await p.evaluate(async({cue,rate})=>{
        const ctx=new OfflineAudioContext(1,rate/2,rate)
        // Defer the live mixer's resume until the complete graph is scheduled.
        ctx.resume=()=>Promise.resolve()
        mixer(ctx)(cue)
        return [...(await ctx.startRendering()).getChannelData(0)]
      },{cue,rate})
      const peak=Math.max(...samples.map(Math.abs))
      const onset=samples.findIndex(x=>Math.abs(x)>.001)/rate
      if(!(peak>.01&&peak<1&&onset>=0&&onset<.025))throw Error(JSON.stringify({cue,peak,onset}))
      console.log(JSON.stringify({cue,rate,peak,onset}))
      pcm.push(...samples)
    }
    if(errors.length)throw Error(errors.join())
    if(process.argv[2]){
      const wav=Buffer.alloc(44+pcm.length*2)
      wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
      wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
      wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28)
      wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34)
      wav.write('data',36);wav.writeUInt32LE(pcm.length*2,40)
      const previewGain=.65/Math.max(...pcm.map(Math.abs))
      pcm.forEach((v,i)=>wav.writeInt16LE(Math.round(v*previewGain*32767),44+2*i))
      fs.writeFileSync(process.argv[2],wav)
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
