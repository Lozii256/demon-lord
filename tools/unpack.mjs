import fs from 'node:fs'
const root=new URL('../king/art/', import.meta.url)
for(const name of fs.readdirSync(root).filter(name=>/^(act\d|rest\d|portraits)\.mjs$/.test(name))){
  const js=new URL(name,root), prefix=name.slice(0,-4)+'/'
  const images=(await import(js)).default
  if(images.every(url=>url.startsWith('file:')))continue
  if(!images.every(url=>url.startsWith('data:image/png;base64,')))throw Error(name)
  fs.mkdirSync(new URL(prefix,root),{recursive:true})
  for(const [i,url] of images.entries()){
    const dst=new URL(prefix+String(i).padStart(2,'0')+'.png',root)
    const png=Buffer.from(url.split(',')[1],'base64')
    if(fs.existsSync(dst)){
      if(!fs.readFileSync(dst).equals(png))throw Error('Existing artwork differs: '+dst.href)
    } else fs.writeFileSync(dst,png,{flag:'wx'})
  }
  fs.writeFileSync(js,"export default Array.from({length:"+images.length+"},(_,i)=>new URL('./"+prefix+"'+String(i).padStart(2,'0')+'.png',import.meta.url).href)\n")
  console.log(name,images.length)
}