import test from 'node:test'
import assert from 'node:assert/strict'
import {SAVE_KEY as key, SAVE_CHAIN, preserveUnreadable, readSave} from './save-store.mjs'
const load = store => readSave(store,raw=>preserveUnreadable(store,raw))
const valid = JSON.stringify({s:{portal:true,seed:77}})
const backup = key+'-unreadable'
function fixture(raw) {
  const map = new Map([[SAVE_CHAIN[1],valid]])
  if (raw !== null) map.set(key,raw)
  return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}
}
test('empty installation and valid current saves need no backup',()=>{
  for(const raw of [null,valid]) {
    const store=fixture(raw), before=new Map(store.map)
    load(store)
    assert.deepEqual(store.map,before)
  }
})
test('keep raw unreadable values exactly once without replacing other backups',()=>{
  for(const raw of ['','{"s":','null','{}','{"s":{"other":true}}']) {
    const store=fixture(raw)
    store.setItem(backup,'prior')
    load(store)
    load(store)
    assert.equal(store.getItem(key),raw)
    assert.equal(store.getItem(backup),'prior')
    assert.equal(store.getItem(backup+'-2'),raw)
    assert.equal(store.map.size,4)
    assert.equal(readSave(store).s.seed,77)
  }
})
test('propagate denied storage access so startup can inhibit writes',()=>{
  for(const method of ['getItem','setItem']) {
    const store=fixture('bad')
    store[method]=()=>{throw Error('denied')}
    assert.throws(()=>load(store),/denied/)
    assert.equal(store.map.get(key),'bad')
  }
})

test('read the current slot only once during recovery',()=>{
  const storage=fixture(valid)
  let calls=0
  storage.getItem=k=>{assert.equal(k,key);assert.equal(++calls,1);return valid}
  assert.equal(load(storage).s.seed,77)
})

import {backupHard,storageWarning} from './save-store.mjs'
for(const type of ['hard-backup','unreadable'])test(type+' preserves sparse legacy slots and rotates exactly five distinct new copies',()=>{
 const base=key+'-'+type, ring=base+'-recent-v27'
 const store=fixture('live')
 store.key=i=>[...store.map.keys()][i]
 Object.defineProperty(store,'length',{get:()=>store.map.size})
 const add=i=>type==='unreadable'?preserveUnreadable(store,String(i)):backupHard(store,i)
 store.setItem(base+'-331','11')
 for(let i=0;i<=11;i++){add(i);add(i)}
 assert.deepEqual(JSON.parse(store.getItem(ring)),['6','7','8','9','10'])
 assert.equal(store.getItem(base+'-331'),'11')
 assert.equal(store.map.size,4)
 const before=store.getItem(ring)
 store.setItem=()=>{throw new Error('quota')}
 assert.throws(()=>add(12),/quota/)
 assert.equal(store.getItem(ring),before)
 assert.equal(store.getItem(key),'live')
 store.map.set(ring,'broken')
 assert.throws(()=>add(13))
 assert.equal(store.getItem(ring),'broken')
 assert.equal(storageWarning(store),false)
 store.map.set('extra','x'.repeat(2097152))
 assert.equal(storageWarning(store),true)
})
