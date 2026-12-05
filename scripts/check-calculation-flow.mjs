import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json');
const { chromium } = require('playwright');
const base = process.env.CALCULATOR_QA_URL || 'http://127.0.0.1:5173';
const browser = await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const context = await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
  const page = await context.newPage(), requests = [], errors = [];
  page.on('request', request=>requests.push(request.url()));
  page.on('pageerror', error=>errors.push(error.message));
  await page.goto(`${base}/ru/?house=diogu`);
  const state = () => page.locator('.qc-photo').evaluate(e=>({...e.dataset}));
  const ended = () => page.waitForFunction(()=>document.querySelector('.qc-photo').dataset.playback==='ended',null,{timeout:20000});
  const payload = () => page.locator('.qc-enquiry [name=configuration]').inputValue().then(JSON.parse);
  assert.equal(await page.locator('[data-qc-result]').isVisible(),false);
  assert.equal(await page.locator('#qc-enquiry').isVisible(),false);
  const options = await page.locator('.qc-config').boundingBox(), visual = await page.locator('.qc-visual').boundingBox();
  assert.ok(options.x < visual.x, 'Desktop choices must be on the left');
  for (const key of ['foundation','assembly','roof']) await page.locator(`[data-qc-option=${key}]`).check();
  assert.equal((await state()).playback,'idle');
  assert.ok(!requests.some(url=>/\.glb|three\.module/.test(url)), '3D loaded before calculation');
  await page.locator('[data-qc-enquire]').click(); await ended();
  assert.equal(await page.locator('[data-qc-result]').isVisible(),true);
  assert.equal((await payload()).options.roof,true);
  await page.locator('[data-qc-stage]').evaluate(e=>{e.value=50;e.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.waitForFunction(()=>document.querySelector('.qc-photo').dataset.walls==='0.5000');
  const partial = await state();
  await page.locator('[data-qc-option=treatment]').check();
  assert.equal(await page.locator('[data-qc-result]').isVisible(),false);
  assert.equal((await payload()).options.treatment,false, 'Draft leaked into applied quote');
  assert.equal((await state()).walls,partial.walls, 'Checkbox started construction');
  await page.evaluate(()=>{
    window.__floors=[];
    new MutationObserver(()=>__floors.push(+document.querySelector('.qc-photo').dataset.floor))
      .observe(document.querySelector('.qc-photo'),{attributes:true,attributeFilter:['data-floor']});
  });
  await page.locator('[data-qc-enquire]').click(); await ended();
  assert.ok((await page.evaluate(()=>__floors)).every(value=>value===1), 'Calculation rebuilt the existing floor');
  assert.equal((await payload()).options.treatment,true);
  assert.equal((await state()).treatment,'1.0000');
  await page.locator('[data-qc-option=roof]').uncheck();
  await page.locator('[data-qc-option=roof]').check();
  assert.equal(await page.locator('[data-qc-result]').isVisible(),true, 'Restoring the calculated draft did not restore its result');
  await page.locator('[data-qc-model]').selectOption('elza');
  assert.equal(await page.locator('[data-qc-result]').isVisible(),false);
  assert.equal((await state()).playback,'idle');
  assert.deepEqual(errors,[]); await context.close();
  console.log('DESKTOP_EXPLICIT_CALCULATION_AND_CONTINUATION_OK');
  for (const lang of ['', 'en/']) {
    const mobile = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const p = await mobile.newPage(); p.on('pageerror',error=>errors.push(error.message));
    await p.goto(`${base}/${lang}?house=naina`); await p.evaluate(()=>document.fonts.ready);
    assert.equal(await p.locator('.qc-visual').isVisible(),false);
    assert.equal(await p.locator('.qc-options').getAttribute('open'),'');
    assert.equal(await p.locator('.qc-scroll').evaluate(e=>e.scrollWidth>e.clientWidth),false, 'Mobile choices overflow');
    await p.locator('[data-qc-option=assembly]').check();
    await p.locator('[data-qc-enquire]').click();
    await p.waitForFunction(()=>document.querySelector('.qc-photo').dataset.playback==='ended',null,{timeout:20000});
    assert.equal(await p.locator('[data-qc-result]').isVisible(),true);
    assert.equal(await p.locator('.qc-options').getAttribute('open'),null);
    assert.equal(await p.locator('.qc-scroll').evaluate(e=>e.scrollWidth>e.clientWidth),false);
    assert.equal((await p.locator('[data-qc-total]').textContent()).includes('GEL'),true);
    assert.deepEqual(errors,[]); await mobile.close();
    console.log(`MOBILE_${lang ? 'EN' : 'KA'}_CHOICES_FIRST_RESULT_AFTER_CLICK_OK`);
  }
} finally { await browser.close(); }
