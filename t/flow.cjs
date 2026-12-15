const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for (const vp of [{width:1440,height:900},{width:390,height:844}]) {
  const p = await b.newPage({viewport:vp});
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(1500);
  console.log(vp.width, await p.evaluate(()=>{const H=innerHeight;return [...document.querySelectorAll('main > *, main > section > *')].filter(e=>e.parentElement.tagName==='MAIN').map(e=>`${(e.className||e.tagName).toString().slice(0,30)} ${(e.offsetHeight/H).toFixed(2)}vh`).join('\n')+'\nTOTAL '+(document.body.scrollHeight/H).toFixed(1)}));
  }
  await b.close();
})();
