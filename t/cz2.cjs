const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch();
  for (const m of [false,true]) {
    const vp = m ? {width:390,height:844} : {width:1440,height:900};
    const p = await b.newPage({ viewport: vp });
    const errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(1500);
    const [top,h] = await p.evaluate(()=>{const e=document.querySelector('.cz-stage');return [e.getBoundingClientRect().top+scrollY,e.offsetHeight]});
    const ts=[0.05,0.3,0.5,0.6,0.7,0.78,0.86,0.95]; let k=0;
    for (const t of ts) {
      await p.evaluate(y=>{window.scrollTo(0,y)}, Math.round(top + t*(h-vp.height))); await p.waitForTimeout(700);
      await p.screenshot({ path: S+`cz2-${m?'m':'d'}-${k++}.jpg`, quality:55 });
    }
    await p.click('.cz-portal'); 
    for (const w of [150,700,1500,2600]) { await p.waitForTimeout(w===150?150:w-[150,700,1500,2600][[150,700,1500,2600].indexOf(w)-1]); await p.screenshot({ path: S+`cold-${m?'m':'d'}-hero-${w}.jpg`, quality:55 }); }
    const [bt,bh] = await p.evaluate(()=>{const e=document.querySelector('.cold-build');return [e.getBoundingClientRect().top+scrollY,e.offsetHeight]});
    k=0; for (const t of [0.05,0.2,0.4,0.6,0.75,0.95]) { await p.evaluate(y=>scrollTo(0,y), Math.round(bt+t*(bh-vp.height))); await p.waitForTimeout(600); await p.screenshot({ path: S+`cold-${m?'m':'d'}-b${k++}.jpg`, quality:55 }); }
    await p.evaluate(()=>document.querySelector('.cold-list').scrollIntoView()); await p.waitForTimeout(600);
    await p.screenshot({ path: S+`cold-${m?'m':'d'}-list.jpg`, quality:55 });
    console.log(m?'m':'d', 'stage screens', h/vp.height, 'hash', await p.evaluate(()=>location.hash), errs);
  }
  await b.close();
})();
