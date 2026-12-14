// Pilote : sert le banc de rendu, charge un GLB, écrit des PNG (stills ou séquence).
// Usage : node drive.cjs job.json
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const job = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const root = __dirname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  let file;
  if (u.startsWith('/model/')) file = job.modelPath;
  else file = path.join(root, u === '/' ? 'index.html' : u);
  if (!file.startsWith(root) && file !== job.modelPath) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(buf);
  });
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: job.config.width, height: job.config.height } });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.type(), m.text()); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction(() => typeof window.setup === 'function');
  const info = await page.evaluate((cfg) => window.setup(cfg), { ...job.config, model: '/model/m.glb' });
  console.log('bbox', JSON.stringify(info));
  fs.mkdirSync(job.outDir, { recursive: true });
  const write = (name, dataUrl) => fs.writeFileSync(path.join(job.outDir, name), Buffer.from(dataUrl.split(',')[1], 'base64'));
  for (const s of job.stills || []) {

    const d = await page.evaluate(([t, pose]) => { if (pose) window.__setPose?.(pose); return window.renderAt(t); }, [s.t ?? 0, s.pose || null]);
    write(s.name, d);
    const pr = await page.evaluate(() => window.__project([[0.78,0,1.17],[-0.78,0,1.17],[0.78,0,-1.17],[-0.78,0,-1.17],[0,0,0]]));
    console.log('still', s.name, 'wheels(px)', JSON.stringify(pr));
  }
  if (job.frames) {
    const { fps, total, prefix } = job.frames;
    const n = Math.round((total / 1000) * fps);
    const t0 = Date.now();
    for (let i = 0; i <= n; i++) {
      const d = await page.evaluate((t) => window.renderAt(t), (i * 1000) / fps);
      write(`${prefix}${String(i).padStart(4, '0')}.png`, d);
    }
    console.log('frames', n + 1, 'in', Math.round((Date.now() - t0) / 1000), 's');
  }
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
