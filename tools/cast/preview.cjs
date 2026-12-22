const {chromium}=require('playwright-core')
;(async()=>{
  const {castGlyph}=await import('../../king/spectacle.mjs')
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
  try{
    const page=await browser.newPage({viewport:{width:864,height:202},deviceScaleFactor:2})
    const rows=[[0,3,'수호','수호 결계'],[1,1,'사격','집중 사격'],[2,1,'마법','저주'],[3,1,'흡혈','송곳니'],[0,1,'근접','검격'],[2,2,'치유','집중 치유']]
    await page.setContent(`<!doctype html><html lang="ko"><style>
      *{box-sizing:border-box}body{margin:0;background:#10192d;color:#fff;font:16px "Noto Sans CJK KR",sans-serif}
      header{color:#ffe5a9;font-weight:bold;padding:14px 23px 10px}small{float:right;color:#acbcd6;font-weight:400}
      main{display:flex;justify-content:center;gap:7px}section{width:132px;background:#1b2943;border:1px solid #324565;border-radius:8px;text-align:center;padding:8px}
      svg{display:block;margin:5px auto 9px;transform:scale(1.7,.884)}b{font-size:17px}span{display:block;margin-top:3px;color:#becde3;font-size:13px}
    </style><header>스킬 준비 문양 <small>v0.12.25 · R6　확대 보기</small></header><main>${rows.map(([origin,job,label,kind])=>{
      const {svg}=castGlyph({origin,job},kind)
      return '<section>'+svg+'<b>'+label+'</b><span>'+kind+'</span></section>'
    }).join('')}</main></html>`)
    await page.screenshot({path:process.argv[2]})
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
