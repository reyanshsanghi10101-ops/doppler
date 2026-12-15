const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const m of [false, true]) {
  const ctx = await b.newContext({ viewport: m?{width:390,height:844}:{width:1440,height:900}, acceptDownloads: true });
  const p = await ctx.newPage();
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  await p.goto('http://localhost:4180/index.html#/menu'); await p.waitForTimeout(1500);
  await p.evaluate(()=>scrollTo(0, document.querySelector('.book-scroll').offsetHeight)); await p.waitForTimeout(2000);
  await p.screenshot({path:`/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/mend-${m?'m':'d'}.jpg`,quality:60});
  const [dl] = await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null), p.click('.book-end .btn.solid')]);
  console.log(m?'m':'d','download', dl && dl.suggestedFilename());
  await p.waitForTimeout(300);
  await p.click('.book-end a.btn'); await p.waitForTimeout(800);
  console.log(m?'m':'d','after book click', await p.evaluate(()=>location.hash));
  }
  await b.close();
})();
