import { createRequire } from 'node:module';
const require = createRequire('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json');
const { chromium } = require('playwright');
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: { width: 640, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = []; page.on('pageerror', (error) => errors.push(error.message));
  const state = () => page.locator('.qc-photo').evaluate((element) => ({ ...element.dataset, progress: document.querySelector('[data-qc-stage]').value, hiddenPage: document.hidden }));
  await page.goto('http://127.0.0.1:5173/ru/?house=diogu');
  await page.waitForFunction(() => document.querySelector('.qc-photo').dataset.playback === 'ended', null, { timeout: 15000 });
  console.log('READY', await state());
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('[data-qc-stage]').fill('40');
  await page.waitForTimeout(500);
  console.log('SEEK', await state());
  const canvas = page.locator('[data-orbit-canvas]');
  if(process.argv.includes('--keys')){
    await canvas.focus();await page.keyboard.press('Space');await page.waitForTimeout(150);await page.keyboard.press('Space');
    if((await state()).playback!=='paused')throw Error('Space did not pause');
    if(await page.locator('[data-qc-playback-label]').textContent()!=='Продолжить')throw Error('Pause button label differs');
    await page.locator('[data-qc-replay]').click({noWaitAfter:true});await page.waitForTimeout(100);
    if((await state()).playback!=='playing')throw Error('Visible continue button did not resume');
    await page.locator('[data-qc-replay]').click({noWaitAfter:true});
    if((await state()).playback!=='paused')throw Error('Visible pause button did not pause');
    await page.screenshot({path:'D:/aibrain/04_projects/GHGE/art/assembly/tap-paused-controls-ru.png'});
    console.log('KEYBOARD_AND_BUTTON_OK');
  }else{
  await canvas.click({ timeout: 5000, noWaitAfter: true });
  await page.waitForTimeout(300);
  console.log('RESUMED', await state());
  await canvas.click({ timeout: 5000, noWaitAfter: true });
  const paused = await state(); await page.waitForTimeout(300);
  const held = await state();
  if (held.playback !== 'paused' || held.progress !== paused.progress) throw new Error('Tap did not freeze the frame');
  console.log('PAUSED', held);
  await canvas.click({ timeout: 5000, noWaitAfter: true });
  await page.waitForTimeout(200);
  console.log('RESUMED_AGAIN', await state());
  await page.waitForTimeout(7000);
  const end = await state(); console.log('AFTER_CONTINUATION', end);
  if (end.playback !== 'ended' || end.view !== 'site') throw new Error('Continuation did not finish');
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('TAP_CHECK_OK');
  }
} finally { await browser.close(); }
