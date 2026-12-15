const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: {width:1440,height:900} });
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(9000);
  await p.screenshot({ path: S+'dc2-auto.jpg', quality:60 });
  const fps = await p.evaluate(()=>new Promise(r=>{let n=0;const t=performance.now();const f=()=>{n++; if(performance.now()-t<1000) requestAnimationFrame(f); else r(n)};requestAnimationFrame(f)}));
  for (let i=0;i<60;i++){ await p.mouse.move(500+i*10, 450); await p.waitForTimeout(60); }
  await p.screenshot({ path: S+'dc2-move.jpg', quality:60 });
  console.log('fps', fps);
  await b.close();
})();
