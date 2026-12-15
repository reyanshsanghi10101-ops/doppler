const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch();
  for (const [name, vp] of [['d',{width:1440,height:900}],['m',{width:390,height:844}]]) {
    const p = await b.newPage({ viewport: vp });
    const errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html');
    await p.waitForTimeout(1500);
    // sweep the pointer left to show bunching
    for (let i=0;i<30;i++){ await p.mouse.move(vp.width*0.8 - i*vp.width*0.018, vp.height*0.4); await p.waitForTimeout(60) }
    await p.screenshot({ path: S+`hk-${name}-hero.png` });
    await p.evaluate(()=>{document.documentElement.style.scrollBehavior='auto'; const r=document.querySelector('.intro-rings').getBoundingClientRect(); scrollTo(0, r.top+scrollY-120)});
    await p.waitForTimeout(1500);
    await p.screenshot({ path: S+`hk-${name}-intro.png` });
    await p.mouse.click(vp.width-200, 37).catch(()=>{});
    await p.evaluate(()=>{ location.hash='#/menu' });
    await p.waitForTimeout(250);
    await p.screenshot({ path: S+`hk-${name}-wave.png` });
    console.log(name, errs);
  }
  await b.close();
})();
