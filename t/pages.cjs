const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/pg/';
  require('fs').mkdirSync(S,{recursive:true});
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p = await b.newPage({viewport:{width:1280,height:800}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  for (const r of ['about','shop','shop/house','drops','reserve','contact','careers','menu']) {
    await p.goto('http://localhost:4180/index.html#/'+r); await p.waitForTimeout(1500);
    await p.screenshot({path:S+r.replace('/','-')+'-0.jpg',quality:55});
    await p.evaluate(()=>window.scrollTo(0,innerHeight*1.1)); await p.waitForTimeout(800);
    await p.screenshot({path:S+r.replace('/','-')+'-1.jpg',quality:55});
  }
  console.log(errs); await b.close();
})();
