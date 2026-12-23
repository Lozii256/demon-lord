/* R86-04-001 — isolated Canvas layout model, NOT the game HUD. */
(function(root){
const fmt=n=>Math.round(n||0).toLocaleString('ko-KR'), mult=n=>'×'+Number(n).toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2});
const overlap=(a,b)=>a.x<b.x+b.w-1e-4&&b.x<a.x+a.w-1e-4&&a.y<b.y+b.h-1e-4&&b.y<a.y+a.h-1e-4;
const centers=n=>n===1?[.8125]:n===2?[.686,.88]:n===3?[.617,.77,.925]:[.599,.717,.835,.94];
function layout(ctx,W,H,f,mode){
 const s=W/1280, v=H/720, fit=(t,max,min,w,family='Arial')=>{for(let n=max;n>=min;n-=1*s){ctx.font='900 '+n+'px '+family;if(ctx.measureText(t).width<=w)return n}return min};
 const val=[String(f.hits)+(mode==='before'?'타':''),mult(f.mult),fmt(f.raw)+(mode==='before'?' 피해':'')];
 const safe={x:.60*W,y:(f.boss?.268:.33)*H,w:.37*W,h:(f.boss?.10:.18)*H};
 const rail={x:.39*W,y:.119*H,w:.58*W,h:.087*H};
 let fields=[],pops=[];
 const rectText=(key,t,x,y,n,align='center',family='Arial',label='',boxHeight=n*1.17)=>{ctx.font='900 '+n+'px '+family;const w=ctx.measureText(t).width+6*s;return {key,t,x:x-w/2,y:y-boxHeight/2,w,h:boxHeight,cx:x,cy:y,n,family,label}};
 if(mode==='before'){
   fields=[rectText('hit',val[0],.39*W,.721*H,1.04/100*W),rectText('chain',val[1],.5*W,.214*H,Math.min((f.mult>=15?.05:f.mult>=5?.04:.03)*W,.33*W/val[1].length),'center','Georgia'),rectText('raw',val[2],.39*W,.943*H,.0125*W)];
   for(const p of f.pops){let n=(f.targets>=3?.0148:f.big?.0272:.0192)*W;let x=Math.min(.94*W,Math.max(.605*W,(p.anchor+(f.shift?.048:0))*W));let y=(f.boss?.219:f.targets>=3?.206:.201)*H+n*.5-8;const b=rectText('pop',fmt(p.value),x,y,n,'center','Arial',p.tag,n*1.13+ (p.tag?12*s:0));b.target=p.id;b.anchor=p.anchor; pops.push(b)}
 }else{
   const parts=[.19,.32,.49], sizes=[40,43,48], labs=[f.finale?'결정타 · HIT':'HIT','연계 배율','누적 표시 피해'];
   let left=rail.x;
   for(let i=0;i<3;i++){const w=rail.w*parts[i],fam=i===1?'Georgia':'Arial',n=fit(val[i],sizes[i]*s,22*s,w-12*s,fam);fields.push(rectText(['hit','chain','raw'][i],val[i],left+w/2,rail.y+rail.h*.60,n,'center',fam,labs[i],n)); left+=w}
   const ordered=f.pops.map(p=>({...p,tag:f.pops.length>1?[String(p.id+1)+'중대',p.tag].filter(Boolean).join(' · '):p.tag})).sort((a,b)=>a.anchor-b.anchor||a.id-b.id);
   const measure=(p,n)=>{ctx.font='900 '+n+'px Arial';const valueWidth=ctx.measureText(fmt(p.value)).width+8*s;ctx.font='700 '+11*s+'px "HUD Korean"';return Math.max(valueWidth,p.tag?ctx.measureText(p.tag).width+8*s:0)*1.10};
   let rows=1, n=(f.big?39:34)*s, gap=9*s;
   const width=list=>list.reduce((a,p)=>a+measure(p,n),0)+Math.max(0,list.length-1)*gap;
   if(width(ordered)>safe.w){rows=2;n=Math.min(n,35*s)}
   let groups=rows===1?[ordered]:[ordered.filter((_,i)=>i%2===0),ordered.filter((_,i)=>i%2===1)];
   while(groups.some(g=>width(g)>safe.w)&&n>22*s)n-=s;
   groups.forEach((g,row)=>{
     if(!g.length)return;
     let xs=g.map(p=>Math.min(safe.x+safe.w-measure(p,n)/2, Math.max(safe.x+measure(p,n)/2,p.anchor*W)));
     for(let i=1;i<g.length;i++)xs[i]=Math.max(xs[i],xs[i-1]+(measure(g[i-1],n)+measure(g[i],n))/2+gap);
     if(xs.at(-1)+measure(g.at(-1),n)/2>safe.x+safe.w){xs[xs.length-1]=safe.x+safe.w-measure(g.at(-1),n)/2;for(let i=g.length-2;i>=0;i--)xs[i]=Math.min(xs[i],xs[i+1]-(measure(g[i],n)+measure(g[i+1],n))/2-gap)}
     g.forEach((p,i)=>{let bh=n*1.10+ (p.tag?13*s:0)+12*s, cy=f.boss?safe.y+safe.h/2:safe.y+(rows===1?.29:(row+.5)/rows)*safe.h;const b=rectText('pop',fmt(p.value),xs[i],cy,n,'center','Arial',p.tag,bh);b.w=measure(p,n);b.x=xs[i]-b.w/2;b.target=p.id;b.anchor=p.anchor;b.tag=p.tag;pops.push(b)});
   });
 }
 return {fields,pops,safe,rail};
}
function draw(ctx,W,H,f,mode,assets){
 const s=W/1280;
 const rect=(x,y,w,h,color,stroke)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=s;ctx.strokeRect(x,y,w,h)}};
 const text=(t,x,y,n,color='#fff1d7',family='HUD Korean',weight=700,outline=0)=>{ctx.font=weight+' '+n*s+'px '+(family==='HUD Korean'?'"HUD Korean", "Noto Sans CJK KR", sans-serif':family);ctx.textAlign='center';ctx.textBaseline='middle';if(outline){ctx.lineJoin='round';ctx.lineWidth=outline*s;ctx.strokeStyle='#150c23';ctx.strokeText(t,x,y)}ctx.fillStyle=color;ctx.fillText(t,x,y)};
 const img=(name,x,y,w,h)=>{const im=assets[name];if(im){ctx.imageSmoothingEnabled=false;ctx.drawImage(im,x,y,w,h)}};
 rect(0,0,W,H,'#100f1c');
 img(f.stage>=10?'battlements':'outskirts',0,0,W,.639*H);
 rect(0,0,W,.639*H,'rgba(12,8,25,.20)');
 // Existing UI footprint, reconstructed from B86 CSS and original art, not a screenshot.
 rect(.02*W,.025*H,.22*W,.067*H,'#171222dc','#706079');text('STAGE '+f.stage+'  ·  '+f.name,.13*W,.056*H,16);
 rect(.341*W,.0205*H,.31875*W,.027*H,'#1e1525','#9d8662');
 const live=f.hp.reduce((a,b)=>a+b,0),max=f.maxHp.reduce((a,b)=>a+b,0);
 rect(.342*W,.022*H,.316*W*(live/max),.023*H,'#9b4151');text('적 체력  '+fmt(live)+' / '+fmt(max),.50*W,.0335*H,12);
 if(f.guard){rect(.39*W,.084*H,.22*W,.032*H,'#282339e0','#756f95');text('수비대 방어',.50*W,.10*H,12)}
 rect(.83*W,.031*H,.143*W,.046*H,'#171222dc','#706079');text('1×  ·  2×  ·  설정',.901*W,.054*H,14);
 f.order.forEach((id,i)=>{const x=(.075+i*.118)*W;img(id,x-62*s,.45*H-35*s,124*s,124*s)});
 const cs=centers(f.maxHp.length);
 cs.forEach((x,i)=>{
  const top=(f.boss?.212:.279)*H,bar=(f.boss?.14:.105)*W;
  rect(x*W-bar/2,top,bar,24*s,'#1c142ee8','#776783');text(f.boss?f.enemyNames[i]:String(i+1)+'중대',x*W,top+6.5*s,11);
  rect(x*W-bar/2+2*s,top+15*s,bar-4*s,5*s,'#342437');
  rect(x*W-bar/2+2*s,top+15*s,(bar-4*s)*Math.max(0,f.hp[i]/f.maxHp[i]),5*s,'#c54b50');
  if(f.boss)img(f.art[i],x*W-105*s,.56*H-155*s,210*s,210*s);
  else for(let j=0;j<8;j++){const col=j%3,row=Math.floor(j/3),sz=58*s;img(f.art[i],x*W+(col-1.5)*37*s+(row%2)*11*s,.40*H+row*26*s,sz,sz)}
 });
 if(f.proc){rect(.02*W,.18*H,.27*W,.064*H,'#20162ded','#a083bb');text('각인 발동  ·  '+f.proc,.155*W,.211*H,14,'#e9d2ff')}
 rect(0,.639*H,W,.361*H,'#141021','#514261');
 f.order.forEach((id,i)=>{const x=(.02+i*.118)*W;rect(x,.659*H,.109*W,.266*H,'#21182e','#715678');img(id,x+.012*W,.665*H,60*s,60*s);text(({S:'해골 검사',D:'다크엘프 궁수',V:'뱀파이어 마법사',F:'데몬 광전사'})[id],x+.0545*W,.788*H,13);text('주사위 '+f.dice[i],x+.0545*W,.842*H,26,'#ffdda0');text(i<2?'빌드업':'피니시',x+.0545*W,.896*H,12,'#d4bdde')});
 rect(.51*W,.659*H,.46*W,.266*H,'#20172b','#715678');text(f.action,.74*W,.736*H,19,'#f4d8a8');text('전투 중',.74*W,.821*H,18,'#dad0e5');
 const L=layout(ctx,W,H,f,mode);
 if(mode==='after'){
  rect(L.rail.x,L.rail.y,L.rail.w,L.rail.h,'#160f22e8','#836354');
  L.fields.forEach((b,i)=>{if(i)rect(b.cx-(i===1?.16:.245)*L.rail.w,L.rail.y+6*s,s,L.rail.h-12*s,'#775c55');text(b.label,b.cx,L.rail.y+9*s,11,'#d2bfd8')});
 }else{text('연계 배율',.5*W,.169*H,14,'#e9c88a')}
 L.fields.forEach(b=>text(b.t,b.cx,b.cy,b.n/s,b.key==='chain'?'#ffe5a4':b.key==='hit'?'#fff0b0':'#fff3dd',b.family,900,mode==='after'?2:3));
 L.pops.forEach(b=>{
  if(mode==='after'){// Anchor pointer is subtle and visual-only; no target reassignment.
    ctx.strokeStyle='#fff1b47a';ctx.lineWidth=s;ctx.beginPath();ctx.moveTo(b.cx,b.cy+b.n*.5);ctx.lineTo(b.anchor*W,b.cy+b.n*.5+8*s);ctx.stroke();
  }
  const color=b.label.includes('낙뢰')?'#bdfffa':b.label.includes('치명')?'#ffeacc':f.big?'#fff1a0':'#f7e7dd';
  text(b.t,b.cx,b.cy-(b.label?6*s:0),b.n/s,color,'Arial',900,mode==='after'?4:3);
  if(b.label)text(b.label,b.cx,b.cy+b.n*.53,11,'#ffdb81','HUD Korean',700,2);
 });
 return L;
}
root.HudLab={layout,draw,centers,overlap,fmt,mult};
})(typeof module!=='undefined'?module.exports:window);
