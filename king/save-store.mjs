// Read newest valid save first and leave every old slot untouched.
export const SAVE_KEY = 'demon-lord-dice-v2'
export const SAVE_CHAIN = [SAVE_KEY,'demon-lord-demo-dice-v2','demon-lord-01211-preview-dice-v2','demon-lord-098-dice-v2','demon-lord-098-dice-v1']
export function readSave(storage) {
  for (const key of SAVE_CHAIN) {
    try {
      const data=JSON.parse(storage.getItem(key))
      if(data?.s?.portal)return data
    } catch {}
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
