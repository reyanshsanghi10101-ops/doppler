const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const m = process.argv[2]==='m';
  const vp = m ? {width:390,height:844} : {width:1440,height:900};
  const p = await b.newPage({ viewport: vp });
  const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', x=>{ if(x.type()==='error') errs.push(x.text()) });
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  await p.goto('http://localhost:4180/index.html');
  await p.evaluate(()=>document.documentElement.style.scrollBehavior='auto');
  await p.waitForTimeout(3500);
  const H = await p.evaluate(()=>document.querySelector('.grains-stage').offsetHeight - innerHeight);
  const pos = [0, 0.33, 0.66, 1.0, 0.5];
  for (let i=0;i<pos.length;i++){
    await p.evaluate(y=>scrollTo(0,y), Math.round(H*pos[i]));
    await p.waitForTimeout(2500);
    if (i===0) { for (let k=0;k<12;k++){ await p.mouse.move(vp.width*(0.55+k*0.02), vp.height*0.5); await p.waitForTimeout(40) } await p.waitForTimeout(150) }
    await p.screenshot({ path: S+`g${m?'m':'d'}-${i}.png` });
  }
  console.log(errs);
  await b.close();
})();
