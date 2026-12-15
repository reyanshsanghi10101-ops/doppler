const { chromium } = require('playwright');
const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for (const [w,h,n] of [[1440,900,'d'],[390,844,'m']]) {
    const p = await b.newPage({ viewport: {width:w,height:h} });
    const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', m=>{ if(m.type()==='error'||m.type()==='warning') errs.push(m.text().slice(0,200)) });
    await p.addInitScript(()=>localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(6000);
    await p.screenshot({ path: S+`st-${n}-0.png` });
    const H = await p.evaluate(()=>document.querySelector('.dc-stage').offsetHeight - innerHeight);
    for (const [f,tag] of [[0.5,'1'],[0.9,'2']]) { await p.evaluate(y=>scrollTo(0,y), Math.round(H*f)); await p.waitForTimeout(5000); await p.screenshot({ path: S+`st-${n}-${tag}.png` }); }
    console.log(n, errs.filter(e=>!e.includes('GL Driver')));
  }
  await b.close();
})();
