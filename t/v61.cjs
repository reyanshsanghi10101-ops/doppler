const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for (const m of [false,true]) {
    const vp = m ? {width:390,height:844} : {width:1440,height:900};
    const p = await b.newPage({ viewport: vp });
    const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', c=>{ if(c.type()==='error') errs.push(c.text()) });
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(1800);
    await p.evaluate(()=>document.documentElement.style.scrollBehavior='auto');
    const tag = m?'m':'d';
    await p.screenshot({ path: S+`v61-hero-${tag}.png` });
    // hero overflow check
    console.log('overflow', await p.evaluate(()=>[...document.querySelectorAll('.chapter h1, .chapter .big')].map(e=>e.scrollWidth>e.clientWidth+2 || e.getBoundingClientRect().right>innerWidth)));
    for (const [sel, ts, nm] of [['.cz-stage',[0.05,0.35,0.7,0.98],'cz'],['.cs-stage',[0.1,0.45,0.75,0.97],'cs']]) {
      const [top,h] = await p.evaluate(s=>{const e=document.querySelector(s);return e?[e.getBoundingClientRect().top+scrollY,e.offsetHeight]:[0,0]}, sel);
      let k=0;
      for (const t of ts) {
        await p.evaluate(y=>scrollTo(0,y), Math.round(top + t*(h-vp.height)));
        await p.waitForTimeout(nm==='cs'?1500:600);
        await p.screenshot({ path: S+`v61-${nm}-${tag}-${k++}.png` });
      }
    }
    console.log('has3d', await p.evaluate(()=>document.querySelector('.cs-stage')?.classList.contains('has-3d')), 'hometab', await p.evaluate(()=>document.querySelector('.home-tab')?.className));
    await p.evaluate(()=>document.querySelector('.home-tab').click()); await p.waitForTimeout(1500);
    console.log('afterHome scrollY', await p.evaluate(()=>scrollY));
    console.log(tag, errs.slice(0,5));
  }
  await b.close();
})();
