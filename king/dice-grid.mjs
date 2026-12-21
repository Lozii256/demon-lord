const colors=['#f2f2ff','#67eda0','#ff953b','#69bbff','#ff4768','#ffda57']
const EMBLEMS=[
'M-31 -6Q-31 -32 0 -32Q31 -32 31 -6L28 9L18 14L16 28H9V19H5V28H-5V19H-9V28H-16L-18 14L-28 9Z M-23 -10L-6 -6Q-5 8 -17 6Q-24 4 -23 -10 M23 -10L6 -6Q5 8 17 6Q24 4 23 -10 M0 1L-5 11H5Z',
'M-28 26L-10 2L-25 -13L-20 -18L-6 -4L11 -21L6 -23L31 -32L22 -7L19 -14L2 3L16 17L11 22L-4 7Z M-31 -27Q20 -22 27 30L20 23Q13 -14 -25 -20Z M-29 9L-16 8L-26 21L-33 22Z',
'M-35 -33L-29 -5L-21 3L-17 -9L-27 -15Z M35 -33L29 -5L21 3L17 -9L27 -15Z M-22 -2L-15 -18L-7 -14L0 -23L7 -14L15 -18L22 -2L17 15L6 29L6 20L0 26L-6 20L-6 29L-17 15Z M-17 -6L-3 1L-7 7L-15 4Z M17 -6L3 1L7 7L15 4Z M-9 11L0 14L9 11L0 19Z',
'M0 -35L10 -23L5 -16L5 -10L19 -10L25 -15L34 -5L25 5L19 0L5 0L5 21L0 34L-5 21L-5 0L-19 0L-25 5L-34 -5L-25 -15L-19 -10L-5 -10L-5 -16L-10 -23Z M0 -12L-5 -5L0 2L5 -5Z M-26 9L-18 9L-10 23L-24 17Z M26 9L18 9L10 23L24 17Z',
'M-36 -24L-17 -18L-7 -8L-8 -22L0 -15L8 -22L7 -8L17 -18L36 -24Q24 -10 32 4Q18 -2 15 13Q7 8 0 28Q-7 8 -15 13Q-18 -2 -32 4Q-24 -10 -36 -24Z M0 -6L6 4L0 13L-6 4Z',
'M-34 -10L-19 -27H19L34 -10L0 32Z M-26 -10L-17 -21H-9L-15 -10Z M26 -10L17 -21H9L15 -10Z M-9 -10L0 -21L9 -10Z M-10 -5H10L0 20Z M-25 -5H-16L-9 13Z M25 -5H16L9 13Z'].map((path,i)=>({color:colors[i],svg:`<svg class="die-icon" viewBox="-40 -40 80 80"><path fill="currentColor" fill-rule="evenodd" d="${path}"/></svg>`}))

// Game order: skeleton, elf, inquisitor, vampire, demon, relic.
const icons=[0,1,3,4,2,5].map(i=>EMBLEMS[i])
export const icon=i=>icons[i]
export function mountDice(host,options){
const root=host.attachShadow({mode:'open'})
root.innerHTML=`<style>*{box-sizing:border-box}
    /* 흑요석 주사위 쟁반 */
    .obsidian-tray {
      position: relative;
      background:
        radial-gradient(circle at 50% 50%, rgba(130, 87, 194, 0.16) 0%, rgba(11, 20, 40, 0.92) 68%, rgba(6, 12, 24, 0.98) 100%);
      border: 2px solid #d2a359;
      box-shadow:
        inset 0 0 45px rgba(0, 0, 0, 0.85),
        inset 0 0 18px rgba(130, 87, 194, 0.25),
        0 14px 36px rgba(0, 0, 0, 0.7);
      overflow: hidden;
    }

    .obsidian-tray::before {
      content: "";
      position: absolute;
      inset: 10px;
      border: 1px dashed rgba(210, 163, 89, 0.28);
      border-radius: 14px;
      pointer-events: none;
    }

    /* 주사위 디자인 */
    .die-slot {
      position: relative;
      width: clamp(60px, 15vw, 94px);
      height: clamp(60px, 15vw, 94px);
      perspective: 600px;
    }

    .die-cube {
      width: 100%;
      height: 100%;
      border-radius: 16px;
      background: linear-gradient(145deg, #222c42 0%, #101726 55%, #070b14 100%);
      border: 2px solid #536682;
      box-shadow:
        0 8px 16px rgba(0, 0, 0, 0.75),
        inset 0 2px 4px rgba(255, 255, 255, 0.16),
        inset 0 -4px 8px rgba(0, 0, 0, 0.75);
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s, box-shadow 0.25s;
    }

    .die-cube::after {
      content: "";
      position: absolute;
      inset: 5px;
      border-radius: 11px;
      border: 1px solid rgba(210, 163, 89, 0.22);
      pointer-events: none;
    }

    .die-icon {
      width: 64%;
      height: 64%;
      filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.8));
      transition: transform 0.2s, filter 0.25s;
    }

    /* 주사위 구르기 애니메이션 */
    @keyframes dieTumble {
      0% { transform: translateY(-28px) rotate(-24deg) scale(0.86); }
      25% { transform: translateY(6px) rotate(18deg) scale(1.06); }
      50% { transform: translateY(-14px) rotate(-14deg) scale(0.95); }
      75% { transform: translateY(4px) rotate(10deg) scale(1.03); }
      100% { transform: translateY(0) rotate(0deg) scale(1); }
    }

    @keyframes dieSpinFast {
      0% { transform: rotate(0deg) scale(0.92); filter: blur(1px); }
      50% { transform: rotate(180deg) scale(1.04); filter: blur(1.5px); }
      100% { transform: rotate(360deg) scale(0.92); filter: blur(1px); }
    }

    @keyframes dieTension {
      0% { transform: scale(1.06) rotate(-6deg); box-shadow: 0 0 18px rgba(226, 179, 255, 0.75), inset 0 0 14px rgba(255, 213, 115, 0.5); }
      50% { transform: scale(1.16) rotate(6deg); box-shadow: 0 0 34px rgba(255, 208, 97, 0.95), inset 0 0 22px rgba(255, 145, 145, 0.75); }
      100% { transform: scale(1.06) rotate(-6deg); box-shadow: 0 0 18px rgba(226, 179, 255, 0.75), inset 0 0 14px rgba(255, 213, 115, 0.5); }
    }

    @keyframes dieSlam {
      0% { transform: scale(1.38) translateY(-18px); }
      55% { transform: scale(0.9) translateY(5px); }
      100% { transform: scale(1) translateY(0); }
    }

    .die-rolling {
      animation: dieSpinFast 0.16s linear infinite;
    }

    .die-tension {
      animation: dieTension 0.28s ease-in-out infinite;
      border-color: #ffd573 !important;
    }

    .die-landed {
      animation: dieTumble 0.3s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    .die-slammed {
      animation: dieSlam 0.34s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    .die-matched {
      transform: translateY(-4px) scale(1.05);
    }

    .die-dimmed {
      opacity: 0.45;
      transform: scale(0.94);
    }

    /* 화면 흔들림 (등급별 강도) */
    @keyframes shakeLight {
      0%, 100% { transform: translate(0, 0); }
      25% { transform: translate(-3px, 2px); }
      50% { transform: translate(3px, -2px); }
      75% { transform: translate(-2px, -1px); }
    }
    @keyframes shakeMedium {
      0%, 100% { transform: translate(0, 0); }
      20% { transform: translate(-6px, 4px); }
      40% { transform: translate(6px, -4px); }
      60% { transform: translate(-5px, -3px); }
      80% { transform: translate(4px, 3px); }
    }
    @keyframes shakeHeavy {
      0%, 100% { transform: translate(0, 0); }
      15% { transform: translate(-11px, 7px) rotate(-0.8deg); }
      30% { transform: translate(11px, -8px) rotate(0.8deg); }
      45% { transform: translate(-9px, -6px) rotate(-0.5deg); }
      60% { transform: translate(9px, 6px) rotate(0.5deg); }
      75% { transform: translate(-6px, 3px); }
      90% { transform: translate(4px, -3px); }
    }

    .shake-light { animation: shakeLight 0.28s ease-out; }
    .shake-medium { animation: shakeMedium 0.38s ease-out; }
    .shake-heavy { animation: shakeHeavy 0.55s ease-out; }

.obsidian-tray{width:100%;container-type:inline-size;border-radius:20px;cursor:pointer;touch-action:none;user-select:none;background-color:#11162a}
#diceRow{display:grid;grid-template-columns:repeat(3,23cqw);justify-content:center;gap:7cqw 6cqw;padding:10cqw 0 18cqw}
.die-slot{width:23cqw;height:23cqw}
.die-cube{border-radius:4cqw}
.die-cube::after{inset:1.2cqw;border-radius:2.8cqw}
canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#meter{position:absolute;left:12%;bottom:10%;height:1.4cqw;width:76%;background:#ffffff20;border-radius:6px;overflow:hidden}
#meter i{display:block;width:100%;height:100%;transform-origin:left;transform:scaleX(0);background:linear-gradient(90deg,#ffe29a,#ffae37,#ff592c)}
</style><main class="obsidian-tray"><div id="diceRow"></div><canvas id="fxCanvas"></canvas><div id="meter"><i></i></div></main>`
    const AudioFX = (() => {
      let output, ctx = null;
      let enabled = true;

      function ensureCtx() {
        if (!enabled || !options().sound) return null;
        if (!ctx) {
          const AudioContext = window.AudioContext || window.webkitAudioContext;
          if (AudioContext) ctx = new AudioContext();
        }
        if(ctx&&!output){output=ctx.createGain();output.connect(ctx.destination)}
        if(output)output.gain.value=options().sfx/100
        if (ctx && ctx.state === 'suspended') ctx.resume();
        return ctx;
      }

      // 흑요석/나무 주사위 부딪히는 소리
      function playClack(pitchScale=1, strength=1) {
        const c=ensureCtx()
        if(!c)return
        const now=c.currentTime
        // A hard edge, a hollow body and a short board resonance.
        const bus=c.createGain()
        bus.gain.value=strength
        bus.connect(output)
        function tap(hz,end,volume,length,type){
          const osc=c.createOscillator(), env=c.createGain()
          osc.type=type
          osc.frequency.setValueAtTime(hz*pitchScale,now)
          osc.frequency.exponentialRampToValueAtTime(end*pitchScale,now+length*.62)
          env.gain.setValueAtTime(0,now)
          env.gain.linearRampToValueAtTime(volume,now+.001)
          env.gain.exponentialRampToValueAtTime(.0001,now+length)
          osc.connect(env).connect(bus)
          osc.start(now);osc.stop(now+length+.002)
        }
        tap(326,145,.30,.105,'triangle')
        tap(862,594,.19,.064,'sine')
        tap(1940,1440,.095,.033,'sine')
        const buf=c.createBuffer(1,Math.ceil(c.sampleRate*.038),c.sampleRate)
        const data=buf.getChannelData(0)
        for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/(data.length*.23))
        const noise=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain()
        noise.buffer=buf
        filter.type='bandpass';filter.frequency.value=1960*pitchScale;filter.Q.value=1.3
        gain.gain.value=.44
        noise.connect(filter).connect(gain).connect(bus)
        noise.start(now)
      }

      // 일치할 때 음정이 올라가는 차임
      function playMatchChime(step) {
        const c = ensureCtx();
        if (!c) return;
        const now = c.currentTime;
        const notes = [440, 523.25, 659.25, 783.99, 1046.5];
        const freq = notes[Math.min(step, notes.length - 1)];

        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain).connect(output);
        osc.start(now);
        osc.stop(now + 0.3);
      }

      // 5번째 주사위 긴장감 라이저
      function playTensionRiser(duration = 0.75) {
        const c = ensureCtx();
        if (!c) return;
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(720, now + duration);

        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(400, now);
        filter.frequency.exponentialRampToValueAtTime(2400, now + duration);

        gain.gain.setValueAtTime(0.02, now);
        gain.gain.linearRampToValueAtTime(0.14, now + duration * 0.85);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(filter).connect(gain).connect(output);
        osc.start(now);
        osc.stop(now + duration + 0.02);
        return () => osc.disconnect();
      }

      // 실패 둔탁음
      function playMiss() {
        const c = ensureCtx();
        if (!c) return;
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.26);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain).connect(output);
        osc.start(now);
        osc.stop(now + 0.3);
      }

      // 전설 / 신화 대폭발 + 웅장한 화음
      function playJackpot(isMythic = false) {
        const c = ensureCtx();
        if (!c) return;
        const now = c.currentTime;

        // 베이스 드롭
        const sub = c.createOscillator();
        const subGain = c.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(isMythic ? 120 : 95, now);
        sub.frequency.exponentialRampToValueAtTime(34, now + 0.7);
        subGain.gain.setValueAtTime(0.42, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
        sub.connect(subGain).connect(output);
        sub.start(now);
        sub.stop(now + 0.8);

        // 반짝이는 아르페지오 화음
        const chord = isMythic ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98] : [440, 554.37, 659.25, 880, 1108.73];
        chord.forEach((f, idx) => {
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
          const t = now + idx * 0.055;
          osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.14, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
          osc.connect(g).connect(output);
          osc.start(t);
          osc.stop(t + 0.9);
        });
      }

      // 역전 번개 파열음
      function playLightning() {
        const c = ensureCtx();
        if (!c) return;
        const now = c.currentTime;
        const bufSize = c.sampleRate * 0.25;
        const buf = c.createBuffer(1, bufSize, c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.35));
        }
        const src = c.createBufferSource();
        src.buffer = buf;
        const filter = c.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 900;
        const g = c.createGain();
        g.gain.setValueAtTime(0.4, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        src.connect(filter).connect(g).connect(output);
        src.start(now);
      }

      return {
        ensureCtx, toggle() { enabled = !enabled; return enabled; },
        playClack, playMatchChime, playTensionRiser, playMiss, playJackpot, playLightning
      };
    })();

    /********************************************************************
     * 3. Canvas 파티클 & 번개 연결선 엔진
     ********************************************************************/
    const fxCanvas = root.getElementById('fxCanvas');
    const fxCtx = fxCanvas.getContext('2d');
    let particles = [];
    let arcs = [];

    function resizeCanvas() {
      const rect = fxCanvas.getBoundingClientRect();
      fxCanvas.width = rect.width;
      fxCanvas.height = rect.height;
    }
    window.addEventListener('resize', resizeCanvas);

    function spawnParticles(x, y, color, count = 20, speed = 4) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const vel = (0.4 + Math.random() * 0.9) * speed;
        particles.push({
          x, y,
          vx: Math.cos(angle) * vel,
          vy: Math.sin(angle) * vel - 1.2,
          size: 2 + Math.random() * 3.5,
          color,
          alpha: 1,
          decay: 0.018 + Math.random() * 0.02
        });
      }
    }

    function spawnArc(x1, y1, x2, y2, color) {
      arcs.push({ x1, y1, x2, y2, color, alpha: 1 });
    }

    function animateFX() {
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

      // 파티클 렌더링
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08; // 중력
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        fxCtx.save();
        fxCtx.globalAlpha = p.alpha;
        fxCtx.fillStyle = p.color;
        fxCtx.shadowColor = p.color;
        fxCtx.shadowBlur = 8;
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }

      // 일치 주사위 간 에너지 아크 렌더링
      for (let i = arcs.length - 1; i >= 0; i--) {
        const a = arcs[i];
        a.alpha -= 0.03;
        if (a.alpha <= 0) {
          arcs.splice(i, 1);
          continue;
        }
        fxCtx.save();
        fxCtx.globalAlpha = a.alpha;
        fxCtx.strokeStyle = a.color;
        fxCtx.lineWidth = 2.5;
        fxCtx.shadowColor = a.color;
        fxCtx.shadowBlur = 12;
        fxCtx.beginPath();
        fxCtx.moveTo(a.x1, a.y1);
        const midX = (a.x1 + a.x2) / 2;
        const midY = (a.y1 + a.y2) / 2 + (Math.random() - 0.5) * 24;
        fxCtx.lineTo(midX, midY);
        fxCtx.lineTo(a.x2, a.y2);
        fxCtx.stroke();
        fxCtx.restore();
      }

      if(busy||particles.length||arcs.length) frame=requestAnimationFrame(animateFX);
    }

const els={trayContainer:root.querySelector('main'),diceRow:root.querySelector('#diceRow')}
const dieElements=[];
    for (let i = 0; i < 6; i++) {
      const slot = document.createElement('div');
      slot.className = 'die-slot';
      const cube = document.createElement('div');
      cube.className = 'die-cube';
      cube.innerHTML = EMBLEMS[i].svg;
      cube.style.color = EMBLEMS[i].color;
      slot.appendChild(cube);
      els.diceRow.appendChild(slot);
      dieElements.push(cube);
    }

    function getDieCenter(idx) {
      const trayRect = fxCanvas.getBoundingClientRect();
      const dieRect = dieElements[idx].getBoundingClientRect();
      return {
        x: dieRect.left - trayRect.left + dieRect.width / 2,
        y: dieRect.top - trayRect.top + dieRect.height / 2
      };
    }

    function triggerShake(level) {
      els.trayContainer.classList.remove('shake-light', 'shake-medium', 'shake-heavy');
      void els.trayContainer.offsetWidth;
      if (level) els.trayContainer.classList.add(level);
    }


let busy=false,skipRoll=null,frame,skipping=false
const bar=root.querySelector('#meter i')
function play(faces,power,done,moving=[0,1,2,3,4,5],miss=false){
 busy=true
 skipping=false
 cancelAnimationFrame(frame)
 particles=[];arcs=[]
 resizeCanvas();animateFX()
 const pace=.68+.32*power
 const timers=[], spins=[], revealed=new Map()
 let silence, chimes=0
 function after(ms,fn){timers.push(setTimeout(fn,ms*pace))}
 function show(i,face){
   const cube=dieElements[i]
   cube.innerHTML=icons[face].svg
   cube.style.color=icons[face].color
 }
 dieElements.forEach((cube,i)=>{
   cube.style.cssText=''
   if(!moving.includes(i)){
    show(i,faces[i])
    cube.className='die-cube'
    cube.style.borderColor='#f6c26b'
    const group=revealed.get(faces[i])||[]
    group.push(i);revealed.set(faces[i],group)
    return
   }
   cube.className='die-cube die-rolling'
   cube.style.borderColor='#536682'
   cube.style.boxShadow=''
   cube.style.animationDuration=(125+35*power)+'ms'
   spins[i]=setInterval(()=>show(i,Math.floor(Math.random()*6)),70)
 })
 AudioFX.playClack(1.08-.30*power,1+.14*power)
 after(54,()=>AudioFX.playClack(1.31,.49))
 if(moving.length>1)after(135,()=>AudioFX.playClack(.91,.64))
 if(power>.8)triggerShake('shake-light')
 function land(i,slam){
   clearInterval(spins[i])
   show(i,faces[i])
   const cube=dieElements[i]
   cube.style.animationDuration=''
   cube.className='die-cube '+(slam?'die-slammed':'die-landed')
 }
 function reveal(i){
   land(i,power>.8&&i===0)
   AudioFX.playClack(.94+i*.08-.22*power,.91+.13*power)
   if(i===0||i===2)after(76,()=>AudioFX.playClack(1.23-i*.09,.34))
   const face=faces[i], group=revealed.get(face)||[]
   group.push(i)
   revealed.set(face,group)
   if(group.length>=3){
     for(const j of group){
       dieElements[j].style.borderColor=icons[face].color
       dieElements[j].style.boxShadow='0 0 16px '+icons[face].color+'88'
     }
     AudioFX.playMatchChime(chimes++)
     const p=getDieCenter(i)
     spawnParticles(p.x,p.y,icons[face].color,10+Math.round(power*6),3)
   }
   const next=moving[moving.indexOf(i)+1]
   if(next===undefined)return after(65,()=>finish(false))
   if(next!==5)return after(210,()=>reveal(next))
   const counts=[...revealed.values()].map(g=>g.length)
   if(counts.some(n=>n>=4)||counts.includes(3)&&counts.includes(2)){
     after(210,()=>{
       dieElements[5].className='die-cube die-tension'
       silence=AudioFX.playTensionRiser(.94*pace)
       after(940,()=>finish(true))
     })
   }else after(450,()=>finish(false))
 }
 skipRoll=()=>finish(false)
 after(220,()=>moving[0]===5?finish(false):reveal(moving[0]))
 function finish(tension){
   timers.forEach(clearTimeout)
   spins.forEach(clearInterval)
   silence?.()
   skipRoll=null
   dieElements.forEach((cube,i)=>{
     if(!cube.classList.contains('die-rolling')&&!cube.classList.contains('die-tension'))return
     land(i,i===5&&(tension||power>.8))
   })
   AudioFX.playClack(.94-.18*power,skipping ? .8:1.12)
   const groups=colors.map((_,i)=>faces.flatMap((x,j)=>x===i?[j]:[])).filter(g=>g.length>1)
   if(miss){
     dieElements.forEach(cube=>{
       cube.style.boxShadow='none'
       cube.style.borderColor='#785865'
       cube.classList.add('die-dimmed')
     })
     AudioFX.playMiss()
     busy=false
     return done(skipping?0:260)
   }
   const straight=groups.length===0
   const matched=new Set(groups.flat())
   const max=Math.max(1,...groups.map(g=>g.length))
 dieElements.forEach((cube,i)=>{
  const color=icons[faces[i]].color
  if(straight||matched.has(i)){
    cube.classList.add('die-matched');cube.style.borderColor=color
    cube.style.boxShadow='0 0 22px '+color+'88, inset 0 0 12px '+color+'33'
    const p=getDieCenter(i);spawnParticles(p.x,p.y,color,(straight||max>=4?18:6)+Math.round(10*power),3.8)
  }else cube.classList.add('die-dimmed')
 })
 for(const group of groups)for(let j=1;j<group.length;j++){
  const p=getDieCenter(group[j-1]),q=getDieCenter(group[j])
  spawnArc(p.x,p.y,q.x,q.y,icons[faces[group[j]]].color)
 }

   triggerShake(max>=5?'shake-heavy':power>.8||straight?'shake-medium':max>=3?'shake-light':'')
   if(straight){
     for(let i=1;i<6;i++){
       const a=getDieCenter(i-1),b=getDieCenter(i)
       spawnArc(a.x,a.y,b.x,b.y,'#ffda79')
     }
     AudioFX.playMatchChime(0)
     AudioFX.playMatchChime(2)
     AudioFX.playMatchChime(4)
   }else if(max>=5)AudioFX.playJackpot(false)
   else if(max>=3)AudioFX.playMatchChime(2)
   else if(groups.length===1)AudioFX.playMiss()
   else AudioFX.playMatchChime(groups.length-1)
   busy=false
   done(skipping?0:260)
 }
}

return {
 play,
 quickSound(){AudioFX.playClack(.96,.95)},
 skip(){skipping=true;skipRoll?.()},
 charge(n){bar.style.transform='scaleX('+n+')'},
 show(faces){
  if(busy)return
  dieElements.forEach((cube,i)=>{
   const face=icons[faces[i]]
   cube.className='die-cube'
   cube.style.cssText=''
   cube.innerHTML=face.svg
   cube.style.color=face.color
  })
 }
}
}
