// Read newest valid save first and leave every old slot untouched.
export const SAVE_KEY = 'demon-lord-dice-v2'
export const SAVE_CHAIN = [SAVE_KEY,'demon-lord-demo-dice-v2','demon-lord-01211-preview-dice-v2','demon-lord-098-dice-v2','demon-lord-098-dice-v1']
export function readSave(storage, onUnreadable) {
  for (const key of SAVE_CHAIN) {
    // A storage access error is not an empty slot. Do not autosave over it.
    const raw = storage.getItem(key)
    if (raw == null) continue
    let data
    try { data = JSON.parse(raw) } catch (error) {
      if (!(error instanceof SyntaxError)) throw error
    }
    if (data?.s?.portal) return data
    if (key === SAVE_KEY) onUnreadable?.(raw)
  }
}
// Legacy snapshots are immutable. A single atomic write rotates only new snapshots.
function archive(storage,base,raw){
  const ring=base+'-recent-v27'
  const prior=storage.getItem(ring)
  const recent=prior===null?[]:JSON.parse(prior)
  if(!Array.isArray(recent)||!recent.every(x=>typeof x==='string'))throw Error('Invalid backup')
  if(recent.includes(raw))return
  const legacy=k=>k===base||k.startsWith(base+'-')&&/^\d+$/.test(k.slice(base.length+1))
  for(let i=0;i<storage.length;i++){
    const k=storage.key(i)
    if(k&&legacy(k)&&storage.getItem(k)===raw)return
  }
  // Preserve compatibility with older readers and minimal storage adapters.
  if(typeof storage.key!=='function')for(const slot of [base,base+'-2']){
    const value=storage.getItem(slot)
    if(value===raw)return
    if(value===null&&prior===null){storage.setItem(slot,raw);return}
  }
  storage.setItem(ring,JSON.stringify([...recent.slice(-4),raw]))
}
export function backupHard(storage,data){
  archive(storage,SAVE_KEY+'-hard-backup',JSON.stringify(data))
}
export function preserveUnreadable(storage,raw){
  archive(storage,SAVE_KEY+'-unreadable',raw)
}
export function storageWarning(storage){
  try{
    let bytes=0
    for(let i=0;i<storage.length;i++){
      const k=storage.key(i)
      bytes+=2*(k.length+(storage.getItem(k)||'').length)
    }
    return bytes>=4*1024*1024
  }catch{return true}
}
