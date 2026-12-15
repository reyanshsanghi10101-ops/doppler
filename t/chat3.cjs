const { chromium } = require('playwright');
(async () => {
  const S='/tmp/claude-0/-home-claude/85705764-9971-5f6a-8577-f925a247257e/scratchpad/';
  const b = await chromium.launch();
  for (const [m,route] of [[false,''],[true,''],[false,'#/menu'],[true,'#/menu']]) {
    const vp = m ? {width:390,height:844} : {width:1440,height:800};
    const p = await b.newPage({ viewport: vp });
    await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
    await p.goto('http://localhost:4180/index.html'+route); await p.waitForTimeout(1200);
    await p.evaluate(()=>scrollTo(0,2500)); await p.waitForTimeout(500);
    await p.click('.chat-fab'); await p.waitForTimeout(400);
    const inp = await p.$('.chat-input input');
    const box = await inp.boundingBox();
    const top = await p.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return e.tagName+'.'+e.className}, [box.x+box.width/2, box.y+box.height/2]);
    await p.mouse.click(box.x+box.width/2, box.y+box.height/2);
    await p.keyboard.type('do you have wifi?');
    console.log(m?'m':'d', route, 'topElem', top, 'value', await inp.inputValue());
    await p.screenshot({path:S+`chat3-${m?'m':'d'}${route?'-menu':''}.png`});
  }
  await b.close();
})();
