const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p = await b.newPage({viewport:{width:1280,height:800}});
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  const t0=Date.now(); p.goto('http://localhost:4180/index.html');
  for (const t of [300,700,1200,2000,3000]) { while(Date.now()-t0<t) await new Promise(r=>setTimeout(r,20)); await p.screenshot({path:S+`load-${t}.jpg`,quality:50}); }
  await b.close();
})();
