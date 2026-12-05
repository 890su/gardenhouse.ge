// Actual UI integration: completed work must survive changes of later options.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json');
const { chromium } = require('playwright');
const browser = await chromium.launch({ headless:true, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport:{width:1280,height:900}, reducedMotion:'reduce' });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${process.env.CONSTRUCTION_QA_URL || 'http://127.0.0.1:5173/ru/'}?house=diogu`);
  const ended = () => page.waitForFunction(() => document.querySelector('.qc-photo').dataset.playback === 'ended', null, {timeout:20000});
  assert.equal(await page.locator('[data-qc-result]').isVisible(), false);
  assert.deepEqual(await page.locator('[data-qc-option]').evaluateAll(inputs=>inputs.slice(0,2).map(input=>input.dataset.qcOption)), ['foundation','assembly']);
  for (const key of ['foundation','assembly','roof']) await page.locator(`[data-qc-option=${key}]`).check();
  assert.equal(await page.locator('[data-qc-result]').isVisible(), false);
  assert.equal(await page.locator('.qc-photo').getAttribute('data-playback'), 'idle');
  await page.locator('[data-qc-enquire]').click();
  await ended();
  await page.emulateMedia({reducedMotion:'no-preference'}); await page.waitForTimeout(100);
  await page.evaluate(() => {
    window.__constructionSamples = [];
    new MutationObserver(() => {
      const d = document.querySelector('.qc-photo').dataset;
      __constructionSamples.push({ foundation:+d.foundation, floor:+d.floor, walls:+d.walls,
        structure:+d.structure, cover:+d.cover, joinery:+d.joinery, direction:d.transitionDirection });
    }).observe(document.querySelector('.qc-photo'), {attributes:true,attributeFilter:['data-cover']});
  });
  for (const cover of [0,1]) {
    await page.evaluate(() => { __constructionSamples.length=0; document.querySelector('[data-qc-option=roof]').click(); });
    assert.equal(await page.locator('[data-qc-result]').isVisible(), false);
    assert.equal(await page.locator('.qc-photo').getAttribute('data-cover'), cover ? '0.0000' : '1.0000');
    await page.locator('[data-qc-enquire]').click();
    await ended();
    const samples = await page.evaluate(() => __constructionSamples);
    assert.ok(samples.some(s=>s.cover>0&&s.cover<1), 'No intermediate roof motion');
    assert.ok(samples.every(s=>['foundation','floor','walls','structure','joinery'].every(key=>s[key]===1)), 'Already built work was reset');
    assert.equal(samples.at(-1).cover, cover);
    console.log(cover ? 'ROOF_ADDED_WITHOUT_REBUILD' : 'ROOF_REVERSED_WITHOUT_REBUILD');
  }
  assert.deepEqual(errors, []);
  console.log('CONSTRUCTION_TRANSITIONS_OK');
} finally { await browser.close(); }
