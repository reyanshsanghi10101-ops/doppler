const { chromium } = require('playwright');
const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for (const [w,h,n] of JSON.parse(process.argv[2])) {
    const p = await b.newPage({ viewport: {width:w,height:h} });
    const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', m=>{ if(m.type()==='error') errs.push(m.text().slice(0,200)) });
    await p.clock.install();
    await p.addInitScript(()=>localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html'); await p.clock.runFor(1500);
    const H = await p.evaluate(()=>document.querySelector('.dc-stage').offsetHeight - innerHeight);
    for (const [f,tag] of JSON.parse(process.argv[3])) { await p.evaluate(y=>scrollTo(0,y), Math.round(H*f)); await p.clock.runFor(1200); await p.waitForTimeout(500); await p.screenshot({ path: S+`la-${n}-${tag}.png` }); }
    console.log(n, errs.filter(e=>!e.includes('GL Driver')));
  }
  await b.close();
})();
