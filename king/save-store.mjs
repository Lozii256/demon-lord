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
export function backupHard(storage,data){
  const key=SAVE_KEY+'-hard-backup'
  const value=JSON.stringify(data)
  if(storage.getItem(key)===value)return
  if(!storage.getItem(key)){storage.setItem(key,value);return}
  for(let n=2;;n++){
    const slot=key+'-'+n, prior=storage.getItem(slot)
    if(prior===value)return
    if(!prior){storage.setItem(slot,value);return}
  }
}

// Preserve the same bytes that failed validation, without re-reading the slot.
export function preserveUnreadable(storage, raw) {
  const base = SAVE_KEY + '-unreadable'
  for (let n = 1; ; n++) {
    const slot = n === 1 ? base : base + '-' + n
    const prior = storage.getItem(slot)
    if (prior === raw) return
    if (prior === null) {
      storage.setItem(slot, raw)
      return
    }
  }
}
