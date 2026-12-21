// Run with Node 22+ from any working directory. No changes to the game sources.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'
import { strict as assert } from 'node:assert'
import { pixel } from '../king/pixels.mjs'
import { enemies, crowns, epithet } from '../king/roster.mjs'
import { bosses } from '../king/raids.mjs'
import { relics } from '../king/dice-relics.mjs'
import { relicUrl } from '../king/relic-art.mjs'
import { crest } from '../king/heraldry.mjs'

const output = new URL('../dist/generated-art/', import.meta.url)
const files = new Set()
function save(name, data) {
  assert(!files.has(name), name)
  files.add(name)
  const file = new URL(name, output)
  mkdirSync(new URL('.', file), { recursive: true })
  writeFileSync(file, data)
}

const uint = n => {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(tag, data) {
  const block = Buffer.concat([Buffer.from(tag), data])
  return Buffer.concat([uint(data.length), block, uint(crc32(block))])
}
function png({ width, height, data }) {
  assert(data.some((v, i) => i % 4 === 3 && v > 0), 'Empty image')
  const header = Buffer.concat([uint(width), uint(height), Buffer.from([8, 6, 0, 0, 0])])
  const stride = 4 * width
  const scanlines = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; ++y)
    scanlines.set(data.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1)
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('IDAT', deflateSync(scanlines)), chunk('IEND', Buffer.alloc(0))
  ])
}

// Use the original game drawing functions. Only emulate the canvas calls they make.
globalThis.document = {
  createElement(tag) {
    assert.equal(tag, 'canvas')
    let image
    const context = {
      createImageData(width, height) {
        return { width, height, data: new Uint8ClampedArray(width * height * 4) }
      },
      putImageData(im, x, y) {
        assert.equal(x, 0)
        assert.equal(y, 0)
        image = im
      },
      fillRect(x, y, w, h) {
        assert.equal(w * h, 1)
        image ??= this.createImageData(canvas.width, canvas.height)
        if (x < 0 || x >= image.width || y < 0 || y >= image.height) return
        const color = Buffer.from(this.fillStyle.slice(1) + 'ff', 'hex')
        image.data.set(color, 4 * (y * image.width + x))
      }
    }
    const canvas = {
      getContext(type) { assert.equal(type, '2d'); return context },
      toDataURL() {
        assert.equal(image.width, this.width)
        assert.equal(image.height, this.height)
        return 'data:image/png;base64,' + png(image).toString('base64')
      }
    }
    return canvas
  }
}
function fromPng(url, dim) {
  assert.match(url, /^data:image\/png;base64,/)
  const bytes = Buffer.from(url.split(',')[1], 'base64')
  assert.equal(bytes.readUInt32BE(16), dim)
  assert.equal(bytes.readUInt32BE(20), dim)
  return bytes
}
const units = []
for (let id = 70; id <= 93; id++) {
  const name = id < 73 ? epithet[id-70] + ' ' + crowns[id-70]
    : id < 88 ? enemies[id-73] : bosses[id-88+21][1]
  units.push(id + '  ' + name)
  for (let n = 0; n <= 103; n++) {
    const pose = n <= 1 ? 'idle' : n <= 3 ? 'step' : n === 4 ? 'windup' :
      n === 5 ? 'attack' : n === 6 ? 'hit' : n <= 8 ? 'fall' : n <= 24 ? 'walk' :
      n <= 40 ? 'run' : n <= 72 ? 'strike' : 'cast'
    save('units/' + id + '/' + String(n).padStart(3, '0') + '-' + pose + '.png',
      fromPng(pixel(id, n), 48))
  }
  if (id < 73) save('portraits/' + id + '.png', fromPng(pixel(id, 0, true), 384))
}
const { ico } = await import('../king/icons.mjs')
const source = file => readFileSync(new URL('../king/' + file + '.mjs', import.meta.url), 'utf8')
const patterns = [...source('icons').matchAll(/^\s*(\w+):\s*\[/gm)].map(m => m[1])
for (const name of patterns) {
  const url = ico(name).match(/src="([^"]+)"/)[1]
  save('icons/' + name + '.png', fromPng(url, 13))
}
const heraldry = [...source('heraldry').matchAll(/^\s*(\w+):\s*'<(path|circle)/gm)].map(m => m[1])
const color = readFileSync(new URL('../king/style.css', import.meta.url), 'utf8')
  .match(/\.crest\{[^}]*?\bcolor:(#[\da-f]+)/i)
for (const name of heraldry) {
  const svg = crest(name, 32).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" color="' + color[1] + '" ')
  assert(!svg.includes('undefined'))
  save('heraldry/' + name + '.svg', svg)
}
const artifacts = Object.keys(relics)
for (const id of artifacts) {
  const svg = decodeURIComponent(relicUrl(id).split(',')[1])
  assert.match(svg, /^<svg.*<\/svg>$/)
  save('relics/' + id + '.svg', svg)
}
assert.deepEqual([patterns.length, heraldry.length, artifacts.length], [21, 12, 31])
const total = files.size
save('README.txt', '\ufeff' + [
  'Demon Lord v0.12.22  |  게임 코드에서 추출한 그림 ' + total + '개', '',
  '원본은 king 폴더의 게임 코드입니다. 게임이 그리는 픽셀과 SVG를 그대로 저장했습니다.',
  '전투 화면에서 추가하는 좌우 반전, 회전, 이동, 타격 효과는 이미지에 포함되지 않습니다.', '',
  'units  |  pixels.mjs에서 추출한 투명 배경 PNG 48×48',
  '폴더명은 외형 ID이며 파일 앞의 세 자리 숫자는 원본 자세 번호입니다.',
  '000~001 대기, 002~003 발걸음, 004 준비, 005 공격, 006 피격, 007~008 쓰러짐',
  '009~024 짧은 보폭, 025~040 긴 보폭, 041~072 무기 공격, 073~103 시전',
  '같은 그림이 이어질 수 있습니다. 072는 공격이 끝난 자세이며 실제 재생 시 대기 자세로 돌아갑니다.',
  '이름은 roster.mjs와 raids.mjs의 기본 이름입니다. 같은 외형을 여러 적이 공유합니다.',
  ...units, '',
  'portraits  |  신화 유닛 70~72의 영입용 PNG 384×384',
  'pixels.mjs의 영입 화면과 동일하게 48×48 그림의 윤곽을 세 번 확대했습니다.', '',
  'icons  |  icons.mjs의 13×13 PNG ' + patterns.length + '개',
  'heraldry  |  heraldry.mjs의 32×32 SVG ' + heraldry.length + '개',
  '파일명은 게임 내부 아이콘 이름입니다. 문장은 단독으로 열어도 보이도록 기본 색상을 지정했습니다.', '',
  'relics  |  relic-art.mjs의 24×24 SVG ' + artifacts.length + '개',
  '각 파일명과 dice-relics.mjs에 등록된 유물 이름은 다음과 같습니다.',
  ...artifacts.map(id => id + '.svg  ' + relics[id][0]), ''
].join('\r\n'))
console.log({ units: 24 * 104, portraits: 3, icons: patterns.length, heraldry: heraldry.length, relics: artifacts.length, total })
