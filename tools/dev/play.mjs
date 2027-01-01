// Drives the real game in headless Chromium with fixed steps. usage: node tools/dev/play.mjs <outdir> <script.js> [quality] [w] [h]
import { createRequire } from 'module'; import fs from 'fs'; const { chromium } = createRequire('/')('playwright');
const [out, script, q = 'low', w = 1280, h = 720] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.SCALE ?? 1) }); const errs = []; const t0 = Date.now();
p.on('console', (m) => { const t = m.text(); if (m.type() == 'error' || t.startsWith('>')) { console.log(((Date.now() - t0) / 1000).toFixed(1), t.slice(0, 600)); if (m.type() == 'error') errs.push(t); } }); p.on('pageerror', (e) => { console.log('PAGEERROR', e.stack?.slice(0, 700)); errs.push(e.message); });
await p.goto(`${process.env.URL ?? 'http://localhost:5173/'}?test&q=${q}`); await p.waitForFunction('window.ready', null, { timeout: 110000 }).catch(() => console.log('NOT READY')); console.log('ready', ((Date.now() - t0) / 1000).toFixed(1));
await p.exposeFunction('snap', async (n) => { await p.screenshot({ path: `${out}/${n}.png` }); });
await p.addScriptTag({ content: fs.readFileSync(new URL('./hooks.js', import.meta.url), 'utf8') });
await p.evaluate(`(async()=>{${fs.readFileSync(script, 'utf8')}})()`).catch((e) => { console.log('SCRIPT', e.message.slice(0, 700)); errs.push(e.message); }); console.log('done', ((Date.now() - t0) / 1000).toFixed(1), 'errors', errs.length); await b.close(); process.exit(errs.length ? 1 : 0);
