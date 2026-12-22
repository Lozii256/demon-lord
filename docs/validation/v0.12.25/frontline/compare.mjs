// node compare.mjs <이전 결과 폴더> <변경 결과 폴더>
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const [prev,out]=process.argv.slice(2)
const load=dir=>JSON.parse(readFileSync(join(dir,'ui.json')))
const old=load(prev),fresh=load(out)
const checks={old:old.sha256,new:fresh.sha256,chromium:fresh.chromium,rows:[]}
assert.ok(old.baseline&&!fresh.baseline&&old.cases.length===10&&fresh.cases.length===10)
assert.equal(old.chromium,fresh.chromium)
for(const [r,dir] of [[old,prev],[fresh,out]]){
 assert.deepEqual(r.errors,[])
 for(const c of r.cases){
  assert.ok(c.pass)
  for(const [f,h] of Object.entries(c.shots)){
   const digest=createHash('sha256').update(readFileSync(join(dir,f))).digest('hex')
   assert.equal(digest,h)
  }
 }
}
for(const cur of fresh.cases){
 const b=old.cases.find(x=>x.tag===cur.tag)
 for(const k of ['before','after','donor','recruit','recipient','target'])assert.deepEqual(cur[k],b[k])
 for(const view of cur.views){
  const oldView=b.views.find(x=>x.name===view.name)
  const text=v=>v.text.replace('마우스에 든 병사의 경험치를 받을 아군을 클릭하세요. 새로 배치한 병사도 선택할 수 있습니다.\n우클릭 또는 Esc로 교체를 취소합니다.','경험치를 받을 아군이나 새 병사를 선택하세요.\n우클릭 또는 Esc로 취소할 수 있어요.').replace(/(?:방어 전열|근접 병사) 1명 → 0명\n[^\n]+/,'').replace(/\s+/g,' ').trim()
  assert.equal(text(view),text(oldView))
  checks.rows.push({tag:cur.tag,view:view.name,unchangedAfterExcludingWarningAndRewordedHelp:true,originalButtonVisible:oldView.button.full,
    newButtonVisible:view.button.full,afterScroll:(view.scrolled||view).button.full})
 }
}
assert.equal(checks.rows.length,20)
writeFileSync(join(out,'comparison.json'),JSON.stringify(checks,null,2)+'\n')
console.log(checks.rows.length,'matched after excluding role warnings and normalizing the reworded control hint')
