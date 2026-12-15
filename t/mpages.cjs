const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/mp/';
  require('fs').mkdirSync(S,{recursive:true});
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:390,height:844}, deviceScaleFactor:1});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  let i=0;
  for (const [r,ys] of [['menu',[0,1.5,4]],['shop',[0,1,2]],['shop/cup',[0,1]],['reserve',[0,1,2]],['about',[0,1,2.5]],['drops',[0.8,2]]]) {
    await p.goto('http://localhost:4180/index.html#/'+r); await p.waitForTimeout(1300);
    for (const y of ys) { await p.evaluate(y=>window.scrollTo(0,innerHeight*y), y); await p.waitForTimeout(700); await p.screenshot({path:S+String(i++).padStart(2,'0')+'.jpg',quality:60}); }
  }
  console.log(errs); await b.close();
})();
