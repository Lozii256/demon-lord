/* Run from a scratch directory: node run.cjs /path/to/extracted/B86 */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
// Canvas host substitutes for Windows Malgun Gothic and Georgia; no game font changes.
for(const [file,alias] of [['/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf','Arial'],['/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf','Georgia'],['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','HUD Korean']]) if(fs.existsSync(file))GlobalFonts.registerFromPath(file,alias);
const H=require('./hud-core.js').HudLab;
const root=path.resolve(process.argv[2]);const E=require(path.join(root,'dist/engine.js'));require(path.join(root,'dist/troops.js'));const T=global.Troops;
const cases=[], all=[], selected=new Map();
const format=(e,stage,r,i,raw,eff,hits)=>({stage:stage.number,name:stage.name,boss:stage.boss,guard:stage.openingGuard,order:r.order.slice(),dice:r.dice.map(d=>d.value),enemyNames:stage.enemies.map(t=>t.name),art:stage.enemies.map(t=>t.art),maxHp:stage.enemies.map(t=>t.hp),hp:e.hp,seed:r.seed,attempt:r.attempt,index:i,hits,raw,eff,mult:E.displayedPeak(e.mult),finale:e.finale,action:e.text,proc:e.imprintEffects?.[0]?.text||'',targets:e.targets.length,shift:!!(e.armorBreak||e.finishBonus),big:e.slot>=2||E.displayedPeak(e.mult)>=30,pops:e.targets.map((id,i)=>({id,anchor:H.centers(stage.enemies.length)[id],value:(e.hitValues?.[i]??e.damage)-(e.imprintEffects||[]).reduce((v,x)=>v+(x.values?.find(p=>p[0]===id)?.[1]||0),0),tag:e.lightning||e.bolt?'연쇄 낙뢰':(e.critTargets?e.critTargets.includes(id):e.critical)?e.explosion?'치명 폭발':'치명타':''})).filter(p=>p.value>0&&e.damage)});
let fights=0,events=0,outcomeChecks=0,eventChecks=0;
for(let seed=1000;seed<1020;seed++){
 const r=E.createRun(seed);
 for(let step=0;step<30;step++){
  if(r.phase==='complete'&&r.stage===10){assert(E.enterStage2(r));}
  if(r.phase!=='prep')break;
  assert(E.roll(r));if(r.gauge===100)E.toggleGauge(r);
  const stage=E.getStage(r),o=E.fight(r),snap=E.serialize(r),digest=JSON.stringify(o);let raw=0,eff=0,hits=0;
  const seq=T.sequence(o.events,o.win);
  for(const [i,e] of seq.entries()){
   raw+=e.damage||0;eff+=e.effective||0;if(e.damage>0)hits++;
   const f=format(e,stage,r,i,raw,eff,hits);events++;eventChecks++;
   all.push(f);
   if(seed===1003&&stage.number===1&&i===seq.length-1)selected.set('real-finish',f);
   if(stage.boss&&f.finale&&!selected.has('boss'))selected.set('boss',f);
   if(stage.number===20&&f.finale&&!selected.has('adel'))selected.set('adel',f);
   if(f.pops.length===4&&!selected.has('four-target'))selected.set('four-target',f);
   if(f.pops.some(p=>p.tag==='치명타')&&!selected.has('critical'))selected.set('critical',f);
  }
  assert.equal(raw,o.raw);assert.equal(eff,o.effective);assert.equal(hits,o.events.filter(e=>e.damage>0).length);
  assert.equal(E.serialize(r),snap);assert.equal(JSON.stringify(o),digest);outcomeChecks++;fights++;
  assert(E.resolve(r,o));
  if(r.phase==='reward'){if(r.offers.length)assert(E.claimEngraving(r,0,r.order.find(k=>!r.gear[k])));else assert(E.advance(r))}
  else if(r.phase==='retry')assert(E.retry(r));
 }
}
assert(selected.has('real-finish'));assert(selected.has('four-target'));assert(selected.has('boss'));
for(const [id,f] of selected)cases.push({...f,id});
const b=selected.get('four-target');for(const size of [4,8,10])cases.push({...b,id:'stress-'+size+'digits',raw:Number('9'.repeat(size+1)),hits:123,mult:999.99,targets:4,big:true,pops:[0,1,2,3].map((id)=>({id,anchor:.82+id*.004,value:Number('9'.repeat(size))-id*123,tag:'치명타'}))});
const metrics=[];
function stats(L,W,H){
 const pp=L.pops;let overlaps=0;for(let i=0;i<pp.length;i++)for(let j=i+1;j<pp.length;j++)if(HudOverlap(pp[i],pp[j]))overlaps++;
 const inbounds=pp.every(b=>b.x>=-1e-4&&b.y>=-1e-4&&b.x+b.w<=W+1e-4&&b.y+b.h<=H+1e-4);
 const zones=pp.every(b=>b.x>=L.safe.x-1e-4&&b.y>=L.safe.y-1e-4&&b.x+b.w<=L.safe.x+L.safe.w+1e-4&&b.y+b.h<=L.safe.y+L.safe.h+1e-4);
 const fields=L.fields;const rail=fields.every(b=>b.x>=L.rail.x-1e-4&&b.y>=L.rail.y-1e-4&&b.x+b.w<=L.rail.x+L.rail.w+1e-4&&b.y+b.h<=L.rail.y+L.rail.h+1e-4);
 let fieldOverlap=0;for(let i=0;i<fields.length;i++)for(let j=i+1;j<fields.length;j++)if(HudOverlap(fields[i],fields[j]))fieldOverlap++;
 const gaze=Math.hypot(fields[0].cx-fields[1].cx,fields[0].cy-fields[1].cy)+Math.hypot(fields[1].cx-fields[2].cx,fields[1].cy-fields[2].cy);
 return {overlaps,inbounds,zones,rail,fieldOverlap,gaze:Math.round(gaze),fieldSizes:fields.map(b=>Math.round(b.n)),popupMin:pp.length?Math.round(Math.min(...pp.map(p=>p.n))):null};
}
const HudOverlap=H.overlap;
(async()=>{
 const assets={};for(const key of ['outskirts','battlements','S','D','V','F','cain','paladin','heavy','archer','mage','shield','adel','king','bishop']){let file=path.join(root,'dist/art48',key+(key==='outskirts'||key==='battlements'?'.webp':'-idle.png'));if(fs.existsSync(file))assets[key]=await loadImage(file)}
 for(const W of [1280,1600,1920]){const Ht=W*9/16,c=createCanvas(W,Ht),ctx=c.getContext('2d');
  let aggregate={width:W,height:Ht,events:all.length,oldWithinEventOverlap:0,newWithinEventOverlap:0,newOutOfSafe:0,newRailOverflow:0,newFieldOverlap:0,newOutOfBounds:0,valuePreservationChecks:0};
  for(const f of all){const l0=H.layout(ctx,W,Ht,f,'before'),l1=H.layout(ctx,W,Ht,f,'after');
   assert.deepEqual(l1.fields.map(b=>b.t),[String(f.hits),H.mult(f.mult),H.fmt(f.raw)]);
   const targetValues=l=>l.pops.map(p=>[p.target,p.t]).sort((a,b)=>a[0]-b[0]);assert.deepEqual(targetValues(l0),targetValues(l1));assert.deepEqual(targetValues(l1),f.pops.map(p=>[p.id,H.fmt(p.value)]).sort((a,b)=>a[0]-b[0]));aggregate.valuePreservationChecks++;
   const old=stats(l0,W,Ht),after=stats(l1,W,Ht);aggregate.oldWithinEventOverlap+=old.overlaps>0;aggregate.newWithinEventOverlap+=after.overlaps>0;aggregate.newOutOfSafe+=!after.zones;aggregate.newRailOverflow+=!after.rail;aggregate.newFieldOverlap+=after.fieldOverlap>0;aggregate.newOutOfBounds+=!after.inbounds}
  const entries=[];
  for(const f of cases){const row={id:f.id};for(const mode of ['before','after']){let L=H.draw(ctx,W,Ht,f,mode,assets);row[mode]=stats(L,W,Ht);
   if(['real-finish','four-target','stress-10digits','boss','adel'].includes(f.id))fs.writeFileSync(path.join(__dirname,`render-${W}-${f.id}-${mode}.jpg`),c.toBuffer('image/jpeg',82));
   }entries.push(row)}
  assert.equal(aggregate.newWithinEventOverlap+aggregate.newOutOfSafe+aggregate.newRailOverflow+aggregate.newFieldOverlap+aggregate.newOutOfBounds,0);
  for(const e of entries)assert(e.after.zones&&e.after.rail&&!e.after.overlaps&&!e.after.fieldOverlap&&e.after.inbounds,e.id);
  metrics.push({aggregate,entries})
 }
 fs.writeFileSync(path.join(__dirname,'fixtures.json'),JSON.stringify(cases,null,2));fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify({scope:'single impact geometry model; no browser/real timed overlay; no player test',fights,events,outcomeChecks,eventChecks,metrics},null,2));
 console.log(JSON.stringify({fights,events,metrics:metrics.map(m=>({aggregate:m.aggregate,entries:m.entries.map(e=>[e.id,e.before.overlaps,e.after.overlaps,e.after.zones,e.after.rail,e.after.fieldOverlap,e.before.gaze,e.after.gaze,e.after.fieldSizes,e.after.popupMin])}))},null,2))
})().catch(e=>{console.error(e);process.exitCode=1});
