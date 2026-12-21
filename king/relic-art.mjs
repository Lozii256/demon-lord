// 24 px inventory art. Keep the race glyph consistent across the charm, coin and banner.
const ramp = s => s.split(' ')
const ink = '100e22', shine = 'fffbe6'
const gold = ramp('713326 bc6326 f0a63c ffda6a fff2ae')
const silver = ramp('36365c 63668d 9baed0 d9e8f7 fffff4')
const ruby = ramp('510f35 a21c46 e83551 ff7b7c ffd1ae')
const jade = ramp('0b3945 116e65 1fba87 6bffc5 d8ffcd')
const sky = ramp('193468 2756ae 379ff1 82e5ff e9ffff')
const violet = ramp('392053 672b93 ad54ed e996ff ffe0ff')
const flame = ramp('612039 b43226 ff652a ffb338 fff677')
const family = [silver, jade, sky, ruby, flame]
const sigil = [
  ['..#####..','.#######.','#########','#..###..#','#..###..#','.###.###.','..#####..','..#.#.#..'],
  ['......###','....#####','..####.##','.####.##.','.###.###.','.##.###..','.#####...','.#.......','#........'],
  ['....#....','...###...','....#....','.#.###.#.','#########','.#.###.#.','....#....','....#....','....#....'],
  ['....#....','...###...','...###...','..#####..','.#######.','.#######.','.#######.','..#####..','...###...'],
  ['#.......#','##.....##','###...###','.#######.','..#####..','.#..#..#.','.#######.','..#####..','...#.#...'],
]

function draw(id) {
  const pixels = Array(24 * 24)
  const dot = (x,y,c) => { if (x>=0 && y>=0 && x<24 && y<24) pixels[y*24+x] = c }
  const bar = (x,y,w,h,c) => {
    for (let j=y; j<y+h; j++) for (let i=x; i<x+w; i++) dot(i,j,c)
  }
  function line(x,y,u,v,c) {
    const len = Math.max(1,Math.abs(u-x),Math.abs(v-y))
    for (let i=0; i<=len; i++) dot(Math.round(x+(u-x)*i/len),Math.round(y+(v-y)*i/len),c)
  }
  function disk(x,y,r,c) {
    for(let i=-r;i<=r;i++){
      const a=Math.floor(Math.sqrt((r+.25)**2-i*i))
      bar(x-a,y+i,a*2+1,1,c)
    }
  }
  function rim(x,y,r,p) {
    disk(x,y+1,r,p[0]);disk(x,y,r,p[2]);disk(x-1,y-1,r-1,p[4])
    disk(x,y,r-1,p[1]);disk(x,y,r-2,p[0]);disk(x,y,r-3,p[1])
  }
  function spark(x,y,c=gold[3]) {
    bar(x-1,y,3,1,c);bar(x,y-2,1,5,c);dot(x,y,shine)
  }
  function jewel(x,y,r,p) {
    for(let i=-r;i<=r;i++){
      const w=r-Math.abs(i)
      bar(x-w,y+i,w*2+1,1,p[i<0?2:0])
      bar(x-w,y+i,w+1,1,p[i<0?3:1])
      dot(x,y+i,p[i<=0?4:2])
    }
    line(x-r,y,x,y-r,p[4]);dot(x-1,y-1,shine)
  }
  function glyph(i,x,y,p) {
    sigil[i].forEach((row,b)=>[...row].forEach((v,a)=>{
      if(v==='#') dot(x+a,y+b,p[b<2?4:b>=7?2:3])
    }))
    if(i===3) bar(x+2,y+4,1,2,shine)
  }
  function die(x,y,p,n) {
    bar(x+1,y,7,10,p[0]);bar(x,y+1,9,8,p[1]);bar(x+1,y+1,7,7,p[3])
    bar(x+1,y,7,1,p[4]);bar(x,y+1,1,6,p[4]);bar(x+1,y+7,7,1,p[2])
    for(const [a,b] of [[2,2],[5,5],[5,2],[2,5]].slice(0,n)) bar(x+a,y+b,2,2,p[0])
  }
  const race = /^(seal|coin|crest)([0-4])$/.exec(id)
  if(race){
    const i=Number(race[2]),p=family[i]
    if(race[1]==='coin'){
      rim(11,11,9,gold);disk(11,11,6,p[0]);glyph(i,7,7,p)
      bar(6,4,3,1,shine);spark(19,5)
    } else if(race[1]==='seal'){
      // Knotted cords, gilt corners and a pair of loose tassels.
      for(const dx of [-1,1]){
        line(11,2,11+dx*4,5,gold[2]);line(11,3,11+dx*3,5,gold[4])
        line(11,17,11+dx*6,21,p[2]);bar(10+dx*5,19,3,3,p[2])
        bar(10+dx*5,19,1,3,p[4]);bar(10+dx*4,18,3,1,gold[3])
      }
      bar(5,6,13,11,p[2]);bar(6,5,11,13,gold[2]);bar(7,6,9,11,p[0])
      bar(6,5,11,1,gold[4]);bar(6,6,1,10,gold[3]);glyph(i,7,7,p)
      jewel(11,4,2,p)
    } else {
      bar(4,4,2,18,gold[1]);bar(4,5,1,16,gold[4]);jewel(5,3,2,gold)
      bar(7,4,14,13,p[1]);bar(7,4,3,13,p[2]);bar(18,4,2,13,p[0])
      for(let y=0;y<4;y++)bar(7+y,17+y,14-y*2,1,y===3?gold[3]:p[1])
      bar(7,4,14,1,gold[4]);bar(7,16,14,1,gold[2]);bar(7,5,1,11,p[4])
      bar(9,6,10,10,p[0]);glyph(i,10,6,p)
    }
  } else switch(id){
    case 'mercy':
      rim(11,11,9,silver);disk(11,11,6,silver[0])
      for(const dx of [-1,1]){
        line(11,16,11+dx*4,9,silver[3]);line(11,15,11+dx*3,9,silver[2])
        line(11+dx*4,9,11+dx*2,7,silver[4]);line(11+dx*2,7,11,10,silver[4])
      }
      jewel(11,12,2,ruby);spark(5,5,silver[4])
      break
    case 'pair':
      bar(5,5,14,14,gold[1]);bar(6,5,12,12,gold[4])
      for(let y of [3,17]){
        bar(3,y+1,18,3,gold[1]);bar(4,y,16,3,gold[3]);bar(4,y,15,1,shine)
        bar(5,y+1,2,3,gold[0]);bar(17,y+1,2,3,gold[0])
      }
      for(let y of [9,11,13])bar(8,y,7,1,gold[1])
      bar(12,13,2,7,ruby[1]);bar(16,13,2,8,ruby[2]);disk(15,13,3,ruby[1]);jewel(15,13,2,ruby)
      break
    case 'triple':
      for(let [x,y,p] of [[11,6,ruby],[6,15,jade],[17,15,sky]]){
        rim(x,y,4,gold);jewel(x,y,3,p)
      }
      spark(11,12)
      break
    case 'split':
      rim(11,11,9,gold);disk(11,11,7,sky[2])
      for(let x=-7;x<=7;x++)bar(11+x,11,1,Math.floor(Math.sqrt(52-x*x))+1,ruby[2])
      disk(8,11,3,ruby[2]);disk(15,11,3,sky[2]);disk(8,11,1,shine);disk(15,11,1,ink)
      break
    case 'reverse':
      for(let i=0;i<7;i++){
        bar(5+i,5+i,13-2*i,1,sky[3]);bar(5+i,18-i,13-2*i,1,sky[2])
        if(i<5){bar(7+i,5+i,9-2*i,1,violet[2]);bar(7+i,18-i,9-2*i,1,sky[0])}
      }
      for(let y of [3,19]){bar(3,y,17,3,gold[1]);bar(4,y,15,1,gold[4])}
      line(11,9,11,15,shine);spark(18,8,violet[3])
      break
    case 'echo':
      rim(11,5,3,gold);disk(11,18,3,gold[1]);disk(11,18,2,gold[3])
      for(let y=6;y<17;y++){
        const w= y===6?3:y<=8?5:y>=15?8:y>=13?7:6
        bar(11-w,y,2*w+1,1,gold[1]);bar(11-w,y,w+3,1,gold[2]);bar(12-w,y,2,1,gold[4])
      }
      bar(3,16,17,1,shine);bar(3,17,17,1,gold[0]);jewel(11,12,2,jade);spark(20,7)
      break
    case 'pin':
      line(3,21,17,7,silver[4]);line(4,21,17,8,silver[2])
      line(9,8,15,14,gold[2]);line(8,8,15,15,shine)
      rim(16,7,5,gold);jewel(16,7,4,ruby);spark(5,13,silver[3])
      break
    case 'finger':
    case 'palm': {
      const hand=id==='palm',p=hand?violet:ruby
      bar(6,11,13,7,p[1]);bar(7,15,11,4,p[1])
      for(let i=0;i<4;i++){
        const y=hand?[5,2,3,6][i]:[2,10,11,12][i],x=7+i*3
        bar(x,y,3,14-y,p[0]);bar(x,y,2,13-y,p[2]);bar(x,y,1,3,p[4])
      }
      for(let t=0;t<5;t++){bar(3+t,9+t,3,4,p[2]);dot(3+t,9+t,p[4])}
      bar(7,18,11,4,gold[1]);bar(7,18,11,1,gold[3]);bar(7,19,2,2,gold[4])
      if(hand){jewel(12,14,3,gold);dot(12,14,ink)}
      else {bar(7,7,3,2,gold[3]);spark(13,5,violet[3])}
      break
    }
    case 'rescue':
      for(let x of [4,14]){
        bar(x,5,5,13,gold[1]);bar(x+1,4,3,14,gold[3]);bar(x+1,5,1,11,shine)
        bar(x,3,5,3,ruby[2]);bar(x,3,5,1,ruby[4])
      }
      bar(6,16,11,4,gold[2]);bar(8,18,7,3,gold[1]);bar(7,16,9,1,shine);spark(11,10,sky[3])
      break
    case 'quartet':
      for(let [x,y,p] of [[11,5,gold],[5,11,ruby],[17,11,sky],[11,17,jade]]){
        jewel(x,y,5,violet);jewel(x,y,3,p)
      }
      spark(11,11)
      break
    case 'forge':
      bar(5,18,15,3,silver[1]);bar(7,16,11,3,silver[2]);bar(9,11,7,6,silver[0])
      bar(10,12,2,5,silver[2]);bar(7,7,14,6,silver[1]);bar(7,7,14,2,silver[3])
      for(let y=0;y<5;y++)bar(2+y,8+y,6-y,1,silver[3-(y>>1)])
      bar(7,7,7,1,shine);jewel(15,11,2,flame);spark(6,4,flame[3]);spark(17,3,flame[2])
      break
    case 'leap':
      jewel(11,12,9,violet);jewel(11,12,7,sky);jewel(11,12,5,jade)
      for(let i=0;i<4;i++){bar(11-i,8+i,1+i*2,1,shine)}
      bar(10,12,3,4,shine);spark(18,6);spark(4,17,sky[3])
      break
    case 'fate':
      for(let i=0;i<10;i++){
        const a=Math.round(i*Math.PI/5*100)/100
        line(11+Math.round(5*Math.cos(a)),11+Math.round(5*Math.sin(a)),11+Math.round(10*Math.cos(a)),11+Math.round(10*Math.sin(a)),gold[3])
      }
      rim(11,11,7,gold);disk(11,11,5,violet[1])
      for(let i=-3;i<=3;i++)bar(4+Math.abs(i)*2,11+i,15-Math.abs(i)*4,1,shine)
      disk(11,11,3,ruby[2]);bar(11,8,1,7,ink);dot(10,10,shine)
      break
    case 'wild':
      die(10,3,violet,4);die(4,10,gold,2);spark(4,6,violet[3]);spark(18,16,jade[3]);break
    case 'greed':
      for(let i=0;i<9;i++){
        const width=10-Math.floor(i/3)
        bar(11-width,6+i,2*width+1,1,gold[1])
        bar(12-width,6+i,2*width-1,1,i<6?ruby[1]:gold[2])
      }
      for(let [x,y] of [[2,5],[11,2],[20,5]]){
        line(x,y,11,16,gold[4]);line(x,y+1,11,17,gold[2]);jewel(x,y,2,gold)
      }
      bar(4,14,15,5,gold[1]);bar(4,14,15,1,shine);bar(5,17,13,1,gold[3]);jewel(11,13,4,gold);jewel(11,13,3,ruby)
      break
    default: jewel(11,11,8,sky)
  }
  // Outline the silhouette, then group same-colour horizontal pixel runs into SVG paths.
  const outline = pixels.slice()
  for(let i=0;i<pixels.length;i++)if(!pixels[i] &&
    (pixels[i-24] || pixels[i+24] || (i%24 && pixels[i-1]) || (i%24<23 && pixels[i+1])))outline[i]=ink
  const paths=new Map()
  for(let y=0;y<24;y++)for(let x=0;x<24;){
    const left=x,c=outline[24*y+x++]
    while(x<24 && outline[24*y+x]===c)x++
    if(c) paths.set(c,(paths.get(c)||'')+'M'+left+' '+y+'h'+(x-left)+'v1H'+left+'z')
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" shape-rendering="crispEdges">'+
    Array.from(paths,([color,d])=>'<path fill="#'+color+'" d="'+d+'"/>').join('')+'</svg>'
}
const cache=new Map()
export function relicUrl(id){
  if(!cache.has(id))cache.set(id,'data:image/svg+xml,'+encodeURIComponent(draw(id)))
  return cache.get(id)
}
export function relicIcon(id){
  return '<img class="relicArt" alt="" draggable="false" src="'+relicUrl(id)+'">'
}
