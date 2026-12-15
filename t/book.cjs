const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch();
  for (const m of [false,true]) {
    const vp = m ? {width:390,height:844} : {width:1440,height:900};
    const p = await b.newPage({ viewport: vp });
    const errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html#/menu'); await p.waitForTimeout(1200);
    const shots = m ? [0,1,2,3,6,4] : [0,1,2,3,4,5,6,7];
    let k=0;
    for (const t of shots) {
      await p.evaluate(()=>{ });
      const cur = await p.evaluate(()=>document.querySelectorAll('.leaf.flipped').length);
      for (let i=cur;i<t;i++) await p.evaluate(()=>document.querySelector('.book-nav .arrow[aria-label="Next page"]').click());
      for (let i=cur;i>t;i--) await p.evaluate(()=>document.querySelector('.book-nav .arrow[aria-label="Previous page"]').click());
      await p.waitForTimeout(t===2 && !m ? 450 : 1300);
      await p.screenshot({ path: S+`bk${m?'m':'d'}-${k++}.png` });
      if (t===2 && !m) { await p.waitForTimeout(900); await p.screenshot({ path: S+`bk${m?'m':'d'}-${k++}.png` }); }
    }
    console.log(errs);
  }
  await b.close();
})();
