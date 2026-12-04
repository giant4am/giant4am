// Streams JPEG frames of index.html for the output timeline (starts at the dissolve, 1.3x speed).
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const T = JSON.parse(execSync(`python3 -c "from timing import *; import json; print(json.dumps(dict(s=SPEED,xa=XFADE_AT,d=DOOR_OPEN_OUT,o=T_OPEN,end=OUT_TOTAL)))"`, {cwd: __dirname}).toString());
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:540,height:960}, deviceScaleFactor:2});
  await p.goto('file://' + __dirname + '/index.html#capture');
  await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(800);
  const n = Math.round((T.end - T.xa) * 30);
  for (let k=0;k<n;k++){ const u = T.xa + k/30, t = T.o + (u - T.d) * T.s;
    await p.evaluate(t=>window.__render(t), t);
    process.stdout.write(await p.screenshot({type:'jpeg', quality:95})); }
  await b.close();
})();
