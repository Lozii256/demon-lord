'use strict';
const fs=require('node:fs'),z=require('node:zlib'),A=require('node:assert/strict'),C=require('./v11/lab/late/checkpoint.cjs');
const [caseName,low0,start0,n0,outdir]=process.argv.slice(2),low=+low0,start=+start0,n=+n0;
A(['D','E18','L'].includes(caseName));global.early=caseName!=='D';global.power=caseName==='L'?[8,16]:[2.6,2.6];
const rows=[],ts=Date.now();
for(let seed=start;seed<start+n;seed++)for(const policy of ['default','sorted']){
 const row=C.run(seed,policy,'waveD_'+low,Array(10).fill(10),100);
 A.equal(row.seed,seed);A.equal(row.policy,policy);A(row.events.filter(e=>e.kind==='retry').length<=100);
 for(const t of row.trace){const w=t[0];A.equal(t[3],Math.round(3600*Math.pow(1.1,w-1)*(global.early&&w<=30&&w%10===0?1.8:1)));A.equal(t[5],+(t[3]===t[4]));}
 rows.push(row);
}
const target=outdir+'/'+caseName+'_'+low+'_'+start+'.json.gz';
fs.writeFileSync(target+'.part',z.gzipSync(JSON.stringify(rows),{level:3}));fs.renameSync(target+'.part',target);
console.log(caseName,low,start,'runs',rows.length,'fights',rows.reduce((n,r)=>n+r.trace.length,0),'80/90/100',[80,90,100].map(w=>rows.filter(r=>r.best>=w).length).join('/'),'seconds',(Date.now()-ts)/1000);
