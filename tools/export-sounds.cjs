'use strict'
// Run with Node 24. Read audio definitions from .., never write into the game.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=path.join(__dirname,'..','king'),out=path.join(__dirname,'../dist/sfx')
const S=48000,TAU=Math.PI*2,frames=t=>Math.round(t*S),read=n=>fs.readFileSync(path.join(src,n+'.mjs'),'utf8')
const sound=read('sound'),grid=read('dice-grid')
const audio=grid.slice(grid.indexOf('const AudioFX ='),grid.indexOf('const fxCanvas ='))
const rolling=grid.slice(grid.indexOf('let busy=false'),grid.indexOf('return {\n play,')).trim()
assert(rolling.endsWith('}'))
const mixer=new vm.Script(sound.replace('export function mixer','function mixer')+'\nmixer')
const tray=new vm.Script(audio+'\n'+rolling+'\n;({AudioFX,play})')
const noop=()=>{}
function param(value){
 let events=[],at=0,last
 return {value,setValueAtTime(v,t){events.push([v,frames(t),0])},linearRampToValueAtTime(v,t){events.push([v,frames(t),1])},exponentialRampToValueAtTime(v,t){events.push([v,frames(t),2])},
 get(i){while(at<events.length&&events[at][1]<=i)last=events[at++]
 if(!last)return this.value
 const event=events[at]
 if(!event||!event[2])return last[0]
 const a=(i-last[1])/(event[1]-last[1])
 return event[2]===1?last[0]+(event[0]-last[0])*a:last[0]*(event[0]/last[0])**a}}
}
function context(){
 const sources=[]
 function node(properties){return Object.assign({connect(dest){this.next=dest;return dest},disconnect(){this.stopTime=ctx.currentTime}},properties)}
 function source(spec){return node({start(t){this.startTime=t;sources.push(this)},stop(t){this.stopTime=t},...spec})}
 const ctx={currentTime:0,state:'running',sampleRate:S,destination:{},sources,
 createGain:()=>node({gain:param(1)}),
 createDynamicsCompressor:()=>node({threshold:param(-24),ratio:param(12),attack:param(.003)}),
 createBuffer(ch,n){assert.equal(ch,1);const d=new Float32Array(n);return {getChannelData:()=>d}},
 createBufferSource:()=>source({}),createOscillator:()=>source({frequency:param(440),type:'sine'}),
 createBiquadFilter:()=>node({frequency:param(350),Q:param(1),type:'lowpass'})}
 return ctx
}
function blep(x,d){
 if(x<d){const a=x/d;return 2*a-a*a-1}
 if(x>1-d){const a=(x-1)/d;return a*a+2*a+1}
 return 0
}
function render(ctx){
 const end=s=>s.stopTime??s.startTime+s.buffer.getChannelData(0).length/S
 const mix=new Float64Array(frames(Math.max(...ctx.sources.map(end))+.025))
 let comp
 for(const s of ctx.sources){
  let phase=0,x1=0,x2=0,y1=0,y2=0
  const data=s.buffer?.getChannelData(0),start=frames(s.startTime),stop=frames(end(s))
  for(let i=start;i<stop;i++){
   let v
   if(data)v=data[i-start]||0
   else{
    let d=s.frequency.get(i)/S
    if(s.type==='sine')v=Math.sin(TAU*phase)
    else if(s.type==='triangle')v=1-4*Math.abs(((phase+.25)%1)-.5)
    else if(s.type==='sawtooth'){let p=(phase+.5)%1;v=2*p-1-blep(p,d)}
    else throw Error(s.type)
    phase=(phase+d)%1
   }
   for(let a=s.next;a!==ctx.destination;a=a.next){
    if(a.gain)v*=a.gain.get(i)
    else if(a.threshold)comp=a
    else{
     const w=TAU*a.frequency.get(i)/S,c=Math.cos(w),q=a.Q.get(i),alpha=Math.sin(w)/(2*(a.type==='bandpass'?q:10**(q/20)))
     let b=a.type==='bandpass'?alpha*(v-x2):a.type==='lowpass'?(1-c)/2*(v+2*x1+x2):(1+c)/2*(v-2*x1+x2)
     const y=(b+2*c*y1-(1-alpha)*y2)/(1+alpha)
     x2=x1;x1=v;y2=y1;y1=y;v=y
    }
   }
   mix[i]+=v
  }
 }
 // Soft knee and 6 ms lookahead model the game's dynamics node.
 if(!comp)return mix
 const delay=frames(.006),processed=new Float64Array(mix.length+delay),knee=30
 let reduction=0
 for(let i=0;i<processed.length;i++){
  const over=20*Math.log10(Math.max(1e-9,Math.abs(mix[i]||0)))-comp.threshold.value
  const need=(1-1/comp.ratio.value)*(over<-knee/2?0:over>knee/2?over:(over+knee/2)**2/(2*knee))
  reduction+=(need-reduction)*(1-Math.exp(-1/(S*(need>reduction?comp.attack.value:.25))))
  if(i>=delay)processed[i]=mix[i-delay]*10**(-reduction/20)
 }
 return processed
}
function synth(callback,isTray){
 const ctx=context(),math=Object.create(Math)
 let seed=220481
 math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 if(!isTray)mixer.runInNewContext({Math:math})(ctx)(callback)
 else{
  const queue=[],colors=Array(6).fill('#eee')
  const dieElements=colors.map(()=>({style:{},classList:{add:noop,contains(){return true}}}))
  const api=tray.runInNewContext({Math:math,window:{AudioContext:function(){return ctx}},options:()=>({sfx:100,sound:true}),
   colors,icons:colors.map(color=>({color})),dieElements,root:{querySelector:noop},cancelAnimationFrame:noop,
   particles:[],arcs:[],resizeCanvas:noop,animateFX:noop,triggerShake:noop,getDieCenter:()=>({x:0,y:0}),spawnParticles:noop,spawnArc:noop,
   setInterval:noop,clearInterval:noop,setTimeout(fn,ms){const q={fn,t:ctx.currentTime+ms/1000};queue.push(q);return q},clearTimeout(q){q.cancel=true}})
  callback(api)
  while(queue.length){queue.sort((a,b)=>a.t-b.t);const q=queue.shift();if(!q.cancel){ctx.currentTime=q.t;q.fn()}}
 }
 return render(ctx)
}
const clips=[]
function add(group,key,label,source,fn,fromGrid=false){
 const samples=synth(fn,fromGrid),peak=samples.reduce((m,v)=>Math.max(m,Math.abs(v)),0)
 assert.ok(Number.isFinite(peak)&&peak>.001,key)
 clips.push({file:group+'/'+key+'.wav',label,source,samples,peak})
}
function cues(group,list){
 for(const spec of list.split(' ')){
  const [key,label]=spec.split('='),k=key.startsWith('grade-')?Number(key.slice(-1)):key
  add(group,key,label,'king/sound.mjs · mixer(ctx)('+JSON.stringify(k)+')',k)
 }
}
cues('02_combat','hit=기본타격 heavy=강타 bow=활 cast=시전 volley=일제사격 guard=방어 remedy=회복 slash=참격 blast=폭발 crimson=진홍 void=공허 ice=얼음 ember=불씨 fall=전사 handShatter=권능파쇄 handStrike=권능강타')
cues('03_boss','boss=보스등장 bossWindup=보스준비 bossImpact-arrow=화살 bossImpact-wave=파동 bossImpact-quake=지진 bossImpact-light=빛 bossImpact-fire=화염 bossImpact-axe=도끼 bossImpact-void=공허 finish=마무리')
cues('04_summon','grade-0=일반 grade-1=고급 grade-2=희귀 grade-3=전설 grade-4=신화 legendDraw=전설소환 mythicDraw=신화소환 roll=굴림신호 miss=실패신호 charge=충전 charged=충전완료 unseal=봉인해제')
cues('05_growth','evolve2=2성진화 evolve3=3성진화 awaken=각성 study=숙련 rise=상승 crown-guard=수호 crown-blood=혈기 crown-blade=검 crown-arrow=화살 crown-support=지원 crown-spell=주문')
cues('06_ui','relic=유물 voucher=교환권 prize=보상 omen=징조 approach=접근 win=승리 loss=패배')
function fx(key,label,method,...args){
 add('01_dice',key,label,'king/dice-grid.mjs · AudioFX.'+method+'('+args.join(',')+')',({AudioFX})=>AudioFX[method](...args),true)
}
fx('clack','주사위 충돌','playClack')
fx('quick','빠른 굴림','playClack',.96,.95)
for(let i=0;i<5;i++)fx('match-'+i,'일치음 '+(i+1),'playMatchChime',i)
fx('tension','마지막 눈 대기','playTensionRiser',.94)
fx('miss','꽝','playMiss')
fx('jackpot','대박','playJackpot',false)
fx('jackpot-mythic','신화 대박 (정의된 변형)','playJackpot',true)
fx('lightning','번개 (정의된 변형)','playLightning')
for(const [key,label,faces,power,miss] of [
 ['roll','일반 굴림',[0,1,0,2,3,0],.5,false],
 ['roll-miss','꽝 굴림',[0,1,2,3,4,0],0,true],
 ['roll-straight','스트레이트',[0,1,2,3,4,5],.65,false],
 ['roll-jackpot','강한 굴림과 대박',[1,1,1,1,2,1],1,false]
])add('01_dice',key,label,'king/dice-grid.mjs · play(['+faces+'], '+power+', …, 전체, '+miss+')',({play})=>play(faces,power,noop,undefined,miss),true)
const scale=Math.min(1,.96/Math.max(...clips.map(c=>c.peak)))
function wav(data){
 const b=Buffer.alloc(44+2*data.length)
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8)
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(S,24)
 b.writeUInt32LE(S*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(data.length*2,40)
 for(let i=0;i<data.length;i++)b.writeInt16LE(Math.round(data[i]*scale*32767),44+2*i)
 return b
}
const rows=[['파일','내용','길이(초)','코드 대응','형식']]
for(const c of clips.sort((a,b)=>a.file.localeCompare(b.file))){
 const dest=path.join(out,c.file)
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 fs.writeFileSync(dest,wav(c.samples))
 rows.push([c.file,c.label,(c.samples.length/S).toFixed(3),c.source,'합성 렌더'])
}
fs.writeFileSync(path.join(out,'manifest.csv'),'\ufeff'+rows.map(row=>row.map(x=>'"'+x.replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
fs.writeFileSync(path.join(out,'README.txt'),[
 'Demon Lord | 효과음 '+clips.length+'종',
 '',
 '게임의 효과음은 브라우저가 실행 중에 합성합니다. 녹음된 원본 효과음 파일은 없습니다.',
 '이 WAV들은 게임의 합성 함수와 재생 순서를 Node.js에서 오프라인으로 실행해 만든 시청용 파일입니다.',
 '48 kHz, 16비트 PCM, 모노입니다. 음악과 다른 효과음은 섞지 않았습니다.',
 'manifest.csv에서 파일명과 대응하는 코드, 재생 길이를 확인할 수 있습니다.',
 '',
 '01_dice/roll.wav는 실제 주사위 연출의 충돌과 일치음을 합친 예시입니다. roll-로 시작하는 다른 굴림도 함께 들어 있습니다.',
 '02_combat에는 공격과 권능, 03_boss에는 보스, 04_summon에는 등급과 소환, 05_growth에는 성장, 06_ui에는 보상과 승패 관련 음이 있습니다.',
 '04_summon/roll.wav와 01_dice/roll.wav는 서로 다른 함수의 소리입니다. 05_growth/study.wav는 음량 조절 확인음으로도 쓰입니다.',
 '',
 '각 파일은 원래의 주파수, 음량 변화, 지연 시간과 재생 길이를 사용합니다. prize.wav의 도입부 무음도 원래 연출에 포함됩니다.',
 '무작위 잡음은 같은 결과를 얻도록 고정했습니다. 브라우저의 발진기, 필터와 압축기는 근사했으므로 실제 기기와 음색 및 음량이 다를 수 있습니다.',
 '주사위 예시는 화면의 타이머 지연 없이 코드에 지정된 시각에 재생했습니다. 렌더 음량 설정은 100%이며 전체 공통 배율은 '+scale.toFixed(4)+'입니다.',
 '게임에 정의된 변형도 포함합니다. 모든 파일이 현재 플레이 중 개별적으로 호출된다는 뜻은 아닙니다.'
].join('\r\n')+'\r\n')
console.log({count:clips.length,scale,duration:clips.reduce((a,c)=>a+c.samples.length/S,0)})

