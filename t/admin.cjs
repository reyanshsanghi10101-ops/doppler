const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport:{width:1440,height:900} });
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(1200);
  await p.click('.chat-fab'); await p.waitForTimeout(400);
  await p.fill('.chat-input input','can I bring my dog'); await p.keyboard.press('Enter'); await p.waitForTimeout(900);
  const btns = await p.$$eval('.chat-panel button, .chat button', bs=>bs.map(b=>b.textContent.trim()));
  console.log('buttons', btns.filter(Boolean).slice(0,20));
  await p.click('text=Ask the team'); await p.waitForTimeout(500);
  const inputs = await p.$$eval('.chat input', is=>is.map(i=>i.name+'|'+i.placeholder+'|'+i.type));
  console.log('inputs', inputs);
  const ins = await p.$$('.chat form input');
  if (ins.length>=2){ await ins[0].fill('Test Guest'); await ins[1].fill('9876543210'); await ins[1].press('Enter'); }
  await p.waitForTimeout(700);
  console.log('store', await p.evaluate(()=>Object.keys(localStorage).map(k=>k+':'+localStorage.getItem(k).length).join(' ')));
  await p.goto('http://localhost:4180/admin.html'); await p.waitForTimeout(1200);
  const nav = await p.$$eval('nav button, nav a, aside button, aside a', bs=>bs.map(b=>b.textContent.trim()));
  console.log('nav', nav);
  const el = await p.$('text=/Customers/');
  if (el) { await el.click(); await p.waitForTimeout(600); }
  const txt = await p.evaluate(()=>document.body.innerText);
  console.log('lead visible', txt.includes('Test Guest'), 'errors', errs);
  await p.screenshot({path:'/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/admin-lead.png'});
  await b.close();
})();
