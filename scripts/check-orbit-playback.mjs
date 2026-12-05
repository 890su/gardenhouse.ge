import { createRequire } from 'node:module';
const require = createRequire('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json');
const { chromium } = require('playwright');
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const assert = (ok, message) => { if (!ok) throw Error(message); };
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  // Slow the QA clock only: software rendering must not finish the camera
  // transition between separate CDP touch commands. Production speed is unchanged.
  await context.addInitScript(() => { const now = performance.now.bind(performance); Object.defineProperty(performance, 'now', { value: () => now() / 4 }); });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const state = () => page.locator('.qc-photo').evaluate(e => ({ ...e.dataset, progress: +document.querySelector('[data-qc-stage]').value }));
  await page.goto('http://127.0.0.1:5173/ru/?house=diogu');
  await page.waitForFunction(() => document.querySelector('.qc-photo').dataset.playback === 'ended', null, { timeout: 15000 });
  await page.locator('.qc-options summary').click();
  await page.locator('[data-qc-option=assembly]').check();
  await page.locator('[data-qc-option=roof]').check();
  await page.waitForFunction(() => document.querySelector('.qc-photo').dataset.playback === 'ended');
  const still = await state(); await page.waitForTimeout(150);
  assert(still.cameraAzimuth === (await state()).cameraAzimuth, 'Reduced motion auto-rotates');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const cdp = await context.newCDPSession(page);
  let point;
  const frame = async value => {
    await page.locator('[data-qc-stage]').fill(String(value));
    await page.locator('.qc-scroll').evaluate(e => { e.style.scrollBehavior = 'auto'; e.scrollTo({top:0,behavior:'instant'}); });
    await page.waitForTimeout(320);
    const b = await page.locator('[data-orbit-canvas]').boundingBox(); point = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const mouse = (type, extra = {}) => cdp.send('Input.dispatchMouseEvent', { type, ...point, ...extra });
  const tap = async () => { await cdp.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{...point,id:0}]}); await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]}); await page.waitForTimeout(25); };
  await frame(0); await tap();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: point.x - 25, y: point.y, id: 0 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: point.x - 25, y: point.y, id: 0 }, { x: point.x + 25, y: point.y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x - 50, y: point.y, id: 0 }, { x: point.x + 50, y: point.y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert((await state()).playback === 'playing', 'Pinch paused assembly'); console.log('PINCH_CONTINUES');
  await tap(); const paused = await state(); await page.waitForTimeout(180); const held = await state();
  console.log('PAUSE_STATES', paused.playback, held.playback, paused.progress, held.progress, paused.cameraAzimuth, held.cameraAzimuth);
  assert(paused.playback === 'paused' && held.progress === paused.progress && held.cameraAzimuth === paused.cameraAzimuth, 'Tap failed to freeze model/camera');
  console.log('TAP_FREEZES_BOTH');
  await frame(100); await tap();
  await cdp.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{...point,id:0}]});
  await cdp.send('Input.dispatchTouchEvent', {type:'touchMove',touchPoints:[{x:point.x+75,y:point.y+10,id:0}]});
  const drag = await state(); await page.waitForTimeout(350); const holding = await state();
  assert(holding.playback === 'playing', 'Final camera drag paused playback');
  assert(holding.cameraAzimuth === drag.cameraAzimuth, 'Camera fought the held gesture');
  assert(+holding.cameraHeight > 0, 'Camera went underground');
  console.log('ENDING_CAMERA_YIELDS');
  await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
  await page.waitForFunction(() => document.querySelector('.qc-photo').dataset.playback === 'ended', null, { timeout: 15000 });
  const end = await state();
  assert(end.view === 'site' && Math.abs(+end.cameraHeight - 2.4) < .02, 'Final site camera was not restored');
  console.log('FINAL_SITE_RESTORED', end.cameraHeight);
  await page.screenshot({ path: 'D:/aibrain/04_projects/GHGE/art/assembly/orbit-final.png' });
  assert(!errors.length, errors.join('\n')); console.log('ORBIT_PLAYBACK_OK');
} finally { await browser.close(); }
