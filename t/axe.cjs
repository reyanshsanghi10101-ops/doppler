const { chromium } = require('playwright'); const fs=require('fs');
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1280,height:800}});
  await p.addInitScript(() => localStorage.setItem('doppler-consent','essential'));
  for (const r of ['cold','','menu','shop','reserve','about','contact']) {
    await p.goto('http://localhost:4180/index.html#/'+r); await p.waitForTimeout(1200);
    await p.addScriptTag({content:axe});
    const res = await p.evaluate(async()=>{const r=await axe.run(document,{runOnly:['wcag2a','wcag2aa']});return r.violations.map(v=>`${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes.slice(0,2).map(n=>n.target.join(' ')).join(' | ')}`)});
    console.log('#/'+r, res);
  }
  await b.close();
})();
