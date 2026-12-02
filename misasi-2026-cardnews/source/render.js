// usage: node render.js preview "i:t,i:t,..."  |  node render.js video [slideIdx...]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const H = __dirname;
const REEL = !!process.env.REEL; const VH = REEL ? 1920 : 1350; const OUT = REEL ? 'out_reel' : 'out';
const TL = JSON.parse(fs.readFileSync(path.join(H, REEL ? 'timeline_reel.json' : 'timeline.json'), 'utf8'));
(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: VH }, deviceScaleFactor: 1 });
  await page.addInitScript(([tl, r]) => { window.TIMELINE = tl; window.REEL = r; }, [TL, REEL]);
  page.on('pageerror', e => console.error('PAGEERR', e.message));
  await page.goto('file://' + path.join(H, 'index.html'));
  await page.evaluate(() => window.ready);
  const mode = process.argv[2];
  if (mode === 'preview') {
    fs.mkdirSync(path.join(H, 'preview'), { recursive: true });
    for (const it of process.argv[3].split(',')) {
      const [i, t] = it.split(':').map(Number);
      await page.evaluate(([i, t]) => window.render(i, t), [i, t]);
      await page.waitForTimeout(50);
      await page.screenshot({ path: path.join(H, 'preview', `${REEL?'r':'p'}${i}_${t}.jpg`), type: 'jpeg', quality: 80 });
    }
  } else {
    const list = process.argv.slice(3).length ? process.argv.slice(3).map(Number) : TL.slides.map((_, i) => i);
    fs.mkdirSync(path.join(H, OUT), { recursive: true });
    for (const i of list) {
      const sd = TL.slides[i];
      const out = path.join(H, OUT, `${String(i + 1).padStart(2, '0')}_${sd.id}.mp4`);
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
        '-i', path.join(H, `audio_${sd.id}${REEL ? '_reel' : ''}.wav`), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
        '-profile:v', 'high', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-shortest', '-movflags', '+faststart', out]);
      ff.stderr.on('data', d => process.stderr.write(d));
      const done = new Promise(r => ff.on('close', r));
      for (let f = 0; f < sd.frames; f++) {
        await page.evaluate(([i, t]) => window.render(i, t), [i, f / 30]);
        const buf = await page.screenshot({ type: 'jpeg', quality: 93 });
        if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      }
      ff.stdin.end(); await done;
      console.log('done', out);
    }
  }
  await browser.close();
})();
