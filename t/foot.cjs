const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch();
  for (const w of [390, 820, 1024, 1280, 1600]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html#/about'); await p.waitForTimeout(1000);
    const f = await p.$('footer'); await f.scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
    const overlap = await p.evaluate(() => { const a=document.querySelector('.foot-brand p').getBoundingClientRect(); return [...document.querySelectorAll('.foot-cols a, .foot-cols b')].some(e=>{const r=e.getBoundingClientRect(); return !(r.right<a.left||r.left>a.right||r.bottom<a.top||r.top>a.bottom)}) });
    console.log(w, 'overlap', overlap);
    await f.screenshot({ path: S+`foot-${w}.png` });
  }
  await b.close();
})();
