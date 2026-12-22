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
