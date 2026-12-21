// Node 22+ • standalone build, no external packages
import fs from 'node:fs'
import path from 'node:path/posix'
const root = new URL('./', import.meta.url)
const file = name => new URL(name,root)
const read = name => fs.readFileSync(file(name),'utf8')
const b64 = data => Buffer.from(data).toString('base64')
const imports = {}, scores = {}
const modules = ['.','king','king/art'].flatMap(dir=>fs.readdirSync(file(dir))
  .filter(k=>k.endsWith('.mjs')&&!k.endsWith('.test.mjs')&&k!=='build.mjs'&&k!=='balance1223.mjs'&&k!=='v01223-playwright.mjs')
  .map(k=>path.join(dir,k))).sort()
for(const k of modules) {
  let source=read(k)
  if(/^king\/art\/(act\d|rest\d|portraits)\.mjs$/.test(k)){
    const images=(await import(file(k))).default
    source='export default '+JSON.stringify(images.map(url=>url.startsWith('file:')?
      'data:image/png;base64,'+b64(fs.readFileSync(new URL(url))):url))
  }
  source=source.replace(/((?:from\s*|import\s*\(?\s*)['"])(\.\.?\/[^'"]+)(['"])/g,(_,a,r,b)=>{
    const key=path.normalize(path.join(path.dirname(k),r))
    if(!modules.includes(key))throw Error(k+' → '+key)
    return a+'dl/'+key+b
  })
  imports['dl/'+k]='data:text/javascript;base64,'+b64(source)
}
for(const k of fs.readdirSync(file('king/music')).filter(k=>k.endsWith('.ogg')).sort())
  scores[path.basename(k,'.ogg')]=b64(fs.readFileSync(file('king/music/'+k)))
const css=read('king/style.css').replace(/url\(art\/(.*?)\)/g,(_,k)=>
  'url(data:image/'+(k.endsWith('.svg')?'svg+xml':'webp')+';base64,'+b64(fs.readFileSync(file('king/art/'+k)))+')')
const html=read('king/index.html')
  .replace(/<link rel="stylesheet".*?>/,()=>'<style>'+css+'</style>')
  .replace(/<script type="module" src="ui.mjs"><\/script>/,()=>'<script>window.scores='+JSON.stringify(scores)+'</script><script type="importmap">'+JSON.stringify({imports})+'</script><script type="module">import "dl/king/ui.mjs"</script>')
if(!html.includes('import "dl/king/ui.mjs"') || !html.includes('<style>')) throw Error('Check HTML entry point')
fs.mkdirSync(file('dist/'),{recursive:true})
const dest='dist/Demon-Lord-v'+JSON.parse(read('package.json')).version+'.html'
fs.writeFileSync(file(dest),html)
console.log(dest,Buffer.byteLength(html),'bytes')