import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const art = Object.fromEntries(
  [
    'meadow.webp',
    'card-back.svg', 'gate95.svg',
  ].map((key) => [
    key,
    'data:image/' +
      (key.endsWith('.svg') ? 'svg+xml' : key.split('.')[1]) +
      ';base64,' +
      read('art/' + key, 'base64'),
  ]),
)
const scores = Object.fromEntries(
  ['haven', 'march', 'crown'].map((k) => [k, read('music/' + k + '.ogg', 'base64')]),
)
const bundled = await build({
  absWorkingDir: process.cwd(),
  entryPoints: [process.argv.includes('--lab') ? 'lab.mjs' : 'ui.mjs'],
  define: { __KING_LAB__: String(process.argv.includes('--lab')) },
  format: 'iife',
  write: false,
  bundle: true,
  minify: true,
})
const css = read('style.css', 'utf8').replace(/url\(art\/(.*?)\)/g, (_, key) => 'url(' + art[key] + ')')
for (const name of Object.keys(art)) delete art[name]
const html = read('index.html', 'utf8')
  .replace(/<link rel="stylesheet".*?>/, () => '<style>' + css + '</style>')
  .replace(
    /<script.*?<\/script>/,
    () =>
      '<script>window.scores=' +
      JSON.stringify(scores) +
      ';window.art=' +
      JSON.stringify(art) +
      ';' +
      bundled.outputFiles[0].text.replaceAll('</script', '<\\/script') +
      '</script>',
  )
write(process.argv[2] || 'play.html', process.argv.includes('--preview') ? html.replaceAll('demon-lord-098','demon-lord-099-preview') : html)
