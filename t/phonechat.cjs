const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:900}});
  await p.goto('http://localhost:4180/phone.html'); await p.waitForTimeout(2000);
  const f = p.frames().find(fr=>fr!==p.mainFrame());
  await f.evaluate(()=>localStorage.setItem('doppler-consent','essential'));
  await f.click('.chat-fab'); await f.waitForTimeout(400);
  await f.click('.chat-input input'); await p.keyboard.type('are you open');  await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  console.log(await f.evaluate(()=>[...document.querySelectorAll('.bubble')].map(b=>b.innerText.slice(0,60))));
  await p.screenshot({path:'/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/phonechat.png'});
  await b.close();
})();
