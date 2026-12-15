#!/usr/bin/env node
/**
 * Renders a reel page (an HTML file with window.seek(ms), window.ready and window.DURATION) to numbered JPEG frames,
 * by driving headless Microsoft Edge, Chrome or Brave over the DevTools protocol. No packages needed (Node 22+).
 *
 *   node marketing/reels/render.mjs <page.html> <framesDir> [--fps 30] [--only 0,90,330]
 *
 * --only renders just those frame numbers (a quick preview). Then encode with encode.swift.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , pageArg, outArg, ...rest] = process.argv;
if (!pageArg || !outArg) {
  console.error('usage: node render.mjs <page.html> <framesDir> [--fps 30] [--only 0,90]');
  process.exit(1);
}
const opt = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : undefined; };
const fps = Number(opt('--fps') ?? 30);
const only = opt('--only')?.split(',').map(Number);
const W = 1080, H = 1920, PORT = 9333;

const browsers = [
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
];
const browser = browsers.find((b) => existsSync(b));
if (!browser) throw new Error('Needs Microsoft Edge, Google Chrome or Brave');

const profile = mkdtempSync(join(tmpdir(), 'reel-'));
const proc = spawn(browser, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`, 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 50 && !targets; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch { await sleep(200); }
}
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));

let nextId = 0;
const pending = new Map();
const events = [];
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } else if (msg.method) events.push(msg);
});
const send = (method, params = {}) => new Promise((resolveMsg, reject) => {
  const id = ++nextId;
  pending.set(id, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolveMsg(msg.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(`${expression}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
  return r.result.value;
};

await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.enable');
await send('Page.navigate', { url: `${pathToFileURL(resolve(pageArg)).href}?render=1` });
for (let i = 0; i < 100 && !events.some((e) => e.method === 'Page.loadEventFired'); i++) await sleep(100);
await evaluate('window.ready');
const duration = await evaluate('window.DURATION');
const total = Math.round(duration * fps);
const frames = only ?? Array.from({ length: total }, (_, i) => i);

const outDir = resolve(outArg);
mkdirSync(outDir, { recursive: true });
const started = Date.now();
for (const f of frames) {
  await evaluate(`window.seek(${(f * 1000) / fps}); new Promise((r) => requestAnimationFrame(() => r(true)))`);
  const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 94, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
  writeFileSync(join(outDir, `${String(f).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64'));
  if (f % 60 === 0) console.log(`frame ${f}/${total} (${((Date.now() - started) / 1000).toFixed(0)}s)`);
}
console.log(`wrote ${frames.length} frames to ${outDir}`);
ws.close();
proc.kill();
