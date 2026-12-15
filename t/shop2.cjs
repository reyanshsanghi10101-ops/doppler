const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [w,h,n] of [[1440,900,'d'],[390,844,'m']]) {
    const p = await b.newPage({ viewport: {width:w,height:h} });
    const errs=[]; p.on('pageerror', e=>errs.push(e.message));
    await p.goto('http://localhost:4180/index.html#/shop'); await p.waitForTimeout(2500);
    await p.screenshot({ path: `/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/shop-${n}.png`, fullPage: true });
    await p.goto('http://localhost:4180/index.html#/shop/tumbler'); await p.waitForTimeout(1500);
    const ch = p.getByText('Charcoal', {exact:true}); if (await ch.count()) await ch.first().click(); await p.waitForTimeout(600);
    await p.screenshot({ path: `/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/tumbler-${n}.png` });
    console.log(n, 'cards', await p.evaluate(()=>0), errs);
  }
  await b.close();
})();
