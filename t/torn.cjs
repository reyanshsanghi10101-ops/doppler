const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch();
  for (const m of [false,true]) {
  const vp = m ? {width:390,height:844} : {width:1440,height:900};
  const p = await b.newPage({ viewport: vp });
  const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  await p.goto('http://localhost:4180/index.html');
  await p.evaluate(()=>{document.documentElement.style.scrollBehavior='auto'; document.querySelector('.torn').scrollIntoView()});
  await p.waitForTimeout(1500);
  await p.mouse.move(vp.width*0.7, vp.height*0.3); await p.waitForTimeout(700);
  await p.screenshot({ path: S+`torn${m?'m':'d'}-0.png` });
  await p.evaluate(()=>document.querySelector('.torn-nav button[aria-label="Next plate"]').click()); await p.waitForTimeout(1600);
  await p.screenshot({ path: S+`torn${m?'m':'d'}-1.png` });
  await p.evaluate(()=>document.querySelector('.torn-nav button[aria-label="Next plate"]').click()); await p.waitForTimeout(1600);
  await p.screenshot({ path: S+`torn${m?'m':'d'}-2.png` });
  console.log(errs);
  }
  await b.close();
})();
