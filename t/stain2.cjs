const { chromium } = require('playwright');
const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for (const [w,h,n] of JSON.parse(process.argv[2])) {
    const p = await b.newPage({ viewport: {width:w,height:h} });
    await p.clock.install();
    await p.addInitScript(()=>localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html');
    await p.clock.runFor(+process.argv[3]||3000);
    await p.screenshot({ path: S+`sc-${n}-0.png` });
    const H = await p.evaluate(()=>document.querySelector('.dc-stage').offsetHeight - innerHeight);
    for (const [f,tag] of [[0.5,'1'],[0.92,'2']]) { await p.evaluate(y=>scrollTo(0,y), Math.round(H*f)); await p.clock.runFor(2500); await p.screenshot({ path: S+`sc-${n}-${tag}.png` }); }
    console.log(n,'done');
  }
  await b.close();
})();
