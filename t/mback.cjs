const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport:{width:1440,height:900} });
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  await p.goto('http://localhost:4180/index.html#/menu'); await p.waitForTimeout(1500);
  await p.evaluate(()=>scrollTo(0, document.querySelector('.book-scroll').offsetHeight)); await p.waitForTimeout(1500);
  const info = await p.evaluate(()=>[...document.querySelectorAll('.pg-backcover a, .pg-backcover button')].map(e=>{const r=e.getBoundingClientRect();const t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [e.textContent, Math.round(r.x),Math.round(r.y),Math.round(r.width), t&&(t.tagName+'.'+t.className).slice(0,60), getComputedStyle(e).pointerEvents]}));
  console.log(info);
  await p.screenshot({path:'/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/mback.jpg',quality:60});
  await b.close();
})();
