#!/usr/bin/env node
// 새벽거인 릴스 썸네일 생성기 (9:16, 1080x1920)
// 사용법:
//   node make_thumbnail.js --bg 사진.png --label "2026 미사시 VIP" \
//     --title "감사의 마음을 담아|{구찌 오스테리아로}|{초대했어요}" --out thumb.png [--top 300] [--size 106]
// 제목: 줄은 | 로 나누고, 노란 강조는 { } 로 감싼다.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
if (!args.bg || !args.title || !args.out) {
  console.error('필수: --bg <사진> --title "<줄1|{노랑}>" --out <저장경로>');
  process.exit(1);
}
const label = args.label || '';
const top = Number(args.top || 300);
const size = Number(args.size || 106);

// Pretendard 폰트 준비 (없으면 npm 에서 받아옴)
const fontDir = path.join(os.homedir(), '.cache', 'pretendard');
const fontPath = (w) => path.join(fontDir, 'package', 'dist', 'public', 'static', `Pretendard-${w}.otf`);
if (!fs.existsSync(fontPath('ExtraBold'))) {
  fs.mkdirSync(fontDir, { recursive: true });
  execSync('npm pack pretendard@1.3.9 --silent && tar xzf pretendard-1.3.9.tgz', { cwd: fontDir, stdio: 'ignore' });
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const titleHtml = args.title.split('|')
  .map((line) => esc(line).replace(/\{([^}]*)\}/g, '<span class="y">$1</span>'))
  .join('<br>');

const html = `<html><head><style>
@font-face{font-family:P;src:url(file://${fontPath('ExtraBold')});font-weight:800}
@font-face{font-family:P;src:url(file://${fontPath('SemiBold')});font-weight:600}
body{margin:0;width:1080px;height:1920px;position:relative;overflow:hidden;font-family:P}
.bg{position:absolute;inset:0;background:url(file://${path.resolve(args.bg)}) center/cover}
.wrap{position:absolute;top:${top}px;left:0;right:0;text-align:center}
.pill{display:inline-block;background:#460070;color:#fff;font-weight:600;font-size:50px;padding:14px 44px;border-radius:999px;margin-bottom:26px}
.t{font-weight:800;font-size:${size}px;line-height:1.24;letter-spacing:-1px;color:#fff;
 -webkit-text-stroke:11px #18091f;paint-order:stroke fill;
 filter:drop-shadow(0 10px 6px rgba(0,0,0,.95)) drop-shadow(0 16px 22px rgba(0,0,0,.9)) drop-shadow(0 0 30px rgba(0,0,0,.7))}
.y{color:#fbdb28}
</style></head><body><div class="bg"></div>
<div class="wrap">${label ? `<div class="pill">${esc(label)}</div>` : ''}<div class="t">${titleHtml}</div></div>
</body></html>`;

(async () => {
  const { chromium } = require('playwright');
  const tmp = path.join(os.tmpdir(), `thumb-${process.pid}.html`);
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + tmp);
  await page.waitForTimeout(500);
  await page.screenshot({ path: args.out });
  await browser.close();
  fs.unlinkSync(tmp);
  console.log('saved', args.out);
})();
