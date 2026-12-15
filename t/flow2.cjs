const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/flow/';
  require('fs').mkdirSync(S,{recursive:true});
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p = await b.newPage({viewport:(process.env.M?{width:390,height:844}:{width:1280,height:800})});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(1500);
  await p.mouse.move(640,400);
  const H = await p.evaluate(()=>document.documentElement.scrollHeight - innerHeight);
  console.log('total screens', (H/800+1).toFixed(1), 'lenis', await p.evaluate(()=>document.documentElement.className));
  let i=0, last=-1;
  while (true) {
    for (let k=0;k<4;k++){ await p.mouse.wheel(0, process.env.M?95:120); await p.waitForTimeout(40); }
    await p.waitForTimeout(700);
    const y = await p.evaluate(()=>scrollY);
    await p.screenshot({path:S+String(i++).padStart(3,'0')+'.jpg', quality:50});
    if (y===last || i>90) break; last=y;
  }
  console.log('frames', i, errs);
  await b.close();
})();
