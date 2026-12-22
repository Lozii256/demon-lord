// Compare automated browser runs to the stable v0.12.26 records.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const [file,out]=process.argv.slice(2)
const hash=createHash('sha256').update(readFileSync(file)).digest('hex')
for(const [mode,seed] of [['easy',4178002180],['normal',110]]){
 const old=JSON.parse(readFileSync('docs/validation/v0.12.26/stable/'+seed+'.json'))
 const current=JSON.parse(readFileSync(out+'/'+mode+'/'+seed+'.json'))
 assert.equal(current.sha256,hash)
 assert.deepEqual(current.errors,[])
 assert.equal(current.rounds.length,old.rounds.length)
 const prompts=[]
 for(const [i,row] of current.rounds.entries()){
  const {decision,used,...now}=row
  const {decision:prior,used:prev,...before}=old.rounds[i]
  assert.deepEqual(now,before)
  if((decision??used)!==(prior??prev)){
   assert.equal((decision??used??'hold'),'hold')
   assert.equal((prior??prev??'hold'),'hold')
   prompts.push(i+1)
  }
 }
 const {skips,...result}=current.final
 const {skips:oldSkips,...ref}=old.final
 assert.deepEqual(result,ref)
 console.log(JSON.stringify({mode,seed,hash,result,skips,oldSkips,prompts,restores:current.checks.length,wins:current.rounds.filter(r=>r.win).length}))
}
