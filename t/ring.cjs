const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch();
  for (const m of [false,true]) {
    const vp = m ? {width:390,height:844} : {width:1440,height:900};
    const p = await b.newPage({ viewport: vp });
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(1500);
    const [top,h] = await p.evaluate(()=>{const e=document.querySelector('.cz-stage');return [e.getBoundingClientRect().top+scrollY,e.offsetHeight]});
    let k=0; for (const t of [0.32,0.4,0.46,0.52,0.58,0.66]) { await p.evaluate(y=>scrollTo(0,y), Math.round(top+t*(h-vp.height))); await p.waitForTimeout(700); await p.screenshot({path:S+`ring-${m?'m':'d'}-${k++}.jpg`,quality:55}); }
  }
  await b.close();
})();
