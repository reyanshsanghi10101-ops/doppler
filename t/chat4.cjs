const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1440,height:900}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(1000);
  await p.click('.chat-fab'); await p.waitForTimeout(300);
  const qs=['hi','are you open on sunday?','where are you located','is there parking?','what should I order','do you have oat milk','is it expensive','do you serve chicken','jain food?','can I bring my dog','how much is the turkish eggs','do you deliver on zomato','how long does shipping take','i want to return a cup','where is my order','any discount code','can I book for a birthday party of 10','do you have wifi','what coffee do you have','are you hiring','pizza','what is doppler','cancel my booking','how do I pay','thanks'];
  for (const q of qs) {
    await p.fill('.chat-input input', q); await p.press('.chat-input input','Enter'); await p.waitForTimeout(120);
    const a = await p.evaluate(()=>{const b=[...document.querySelectorAll('.bubble.bot')];return b[b.length-1].innerText.replace(/\n/g,' ')});
    console.log('Q:',q,'\n  A:',a.slice(0,170));
  }
  console.log(errs); await b.close();
})();
