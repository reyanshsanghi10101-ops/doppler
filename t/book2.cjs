const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for (const m of [false,true]) {
    const vp = m ? {width:390,height:844} : {width:1440,height:900};
    const p = await b.newPage({ viewport: vp });
    const errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html#/menu'); await p.waitForTimeout(1200);
    const info = await p.evaluate(()=>{const e=document.querySelector('.book-scroll');return {top:e.getBoundingClientRect().top+scrollY,h:e.offsetHeight,leaves:document.querySelectorAll('.leaf').length}});
    console.log(info);
    const max = info.leaves-1;
    const ts = m ? [0,0.5,1,2.45,4] : [0,0.35,0.5,1,1.5,2,3.6,5];
    let k=0;
    for (const t of ts) {
      await p.evaluate(([y])=>scrollTo(0,y), [info.top + t/max*(info.h-vp.height)]);
      await p.waitForTimeout(1300);
      await p.screenshot({ path: S+`sb${m?'m':'d'}-${k++}.png` });
    }
    console.log(errs);
  }
  await b.close();
})();
