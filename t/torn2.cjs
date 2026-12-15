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
    const top = await p.evaluate(()=>document.querySelector('.torn-stage').getBoundingClientRect().top+scrollY);
    const vh = vp.height, SEG=0.8;
    const ts = m ? [-0.3, 0.4, 0.85, 1.4] : [-0.3, 0.1, 0.4, 0.8, 0.9, 1.4, 3.4];
    let k=0;
    for (const t of ts) {
      await p.evaluate(y=>scrollTo(0,y), Math.round(top - vh*0.55 + t*vh*SEG));
      await p.waitForTimeout(900);
      await p.screenshot({ path: S+`tn${m?'m':'d'}-${k++}.png` });
    }
    // open the chat
    await p.evaluate(()=>document.querySelector('.chat-fab').click()); await p.waitForTimeout(400);
    await p.fill('.chat-input input','how much is the turkish eggs'); await p.evaluate(()=>document.querySelector('.chat-input button').click());
    await p.waitForTimeout(300);
    await p.evaluate(()=>[...document.querySelectorAll('.chat-quick button')][0].click()); await p.waitForTimeout(300);
    await p.fill('.chat-input input','do you have wifi'); await p.evaluate(()=>document.querySelector('.chat-input button').click());
    await p.waitForTimeout(600);
    await p.screenshot({ path: S+`chat${m?'m':'d'}.png` });
    console.log(errs);
  }
  await b.close();
})();
