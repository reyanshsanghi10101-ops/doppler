const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for (const m of [false,true]) {
    const vp = m ? {width:390,height:844} : {width:1440,height:900};
    const p = await b.newPage({ viewport: vp });
    const errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(1500);
    await p.evaluate(()=>document.documentElement.style.scrollBehavior='auto');
    const [top,h] = await p.evaluate(()=>{const e=document.querySelector('.cs-stage');return [e.getBoundingClientRect().top+scrollY,e.offsetHeight]});
    let k=0;
    for (const t of [0.15,0.4,0.7,0.95]) {
      await p.evaluate(y=>scrollTo(0,y), Math.round(top + t*(h-vp.height)));
      await p.waitForTimeout(600);
      await p.screenshot({ path: S+`cs${m?'m':'d'}-${k++}.png` });
    }
    console.log(errs);
  }
  await b.close();
})();
