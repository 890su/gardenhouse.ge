// Narrow desktop regression: deterministic foreground clock; no enquiry/backend requests.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { site } from '../site.config.mjs';
const require = createRequire('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json');
const { chromium } = require('playwright');
assert.equal(site.promo.delayMs, 30000);
const base = process.env.PROMO_QA_URL || 'http://127.0.0.1:5173/ru/';
const browser = await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});

async function desktop(blockStorage=false) {
  const context = await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  await context.addInitScript(({blockStorage})=>{
    let now=0,hidden=false;const ticks=[];
    Object.defineProperty(performance,'now',{value:()=>now});
    Object.defineProperty(document,'hidden',{get:()=>hidden});
    const nativeInterval=window.setInterval.bind(window);
    window.setInterval=(callback,delay,...args)=>delay===1000?(ticks.push(()=>callback(...args)),-ticks.length):nativeInterval(callback,delay,...args);
    window.__promoAdvance=milliseconds=>{now+=milliseconds;ticks.forEach(tick=>tick());};
    window.__promoVisibility=value=>{hidden=value;document.dispatchEvent(new Event('visibilitychange'));};
    // The broken launch's state must not suppress the revised campaign.
    sessionStorage.setItem('ghge-promo-banner-seen','1');
    localStorage.setItem('ghge-promo-dismissed-at',String(Date.now()));
    if(blockStorage){Storage.prototype.getItem=()=>{throw new Error('Storage blocked');};Storage.prototype.setItem=()=>{throw new Error('Storage blocked');};}
  },{blockStorage});
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base);await page.locator('[data-nr-stop]').first().waitFor({state:'attached'});
  return {context,page,errors};
}
const visible=page=>page.locator('[data-promo-banner]').isVisible();
const tick=(page,ms)=>page.evaluate(ms=>window.__promoAdvance(ms),ms);
const views=page=>page.evaluate(()=>(window.dataLayer||[]).filter(event=>event.event==='promo_banner_view').length);
try {
  const {context,page,errors}=await desktop();
  await tick(page,29000);assert.equal(await visible(page),false,'banner appeared before 30 foreground seconds');
  await page.evaluate(()=>window.__promoVisibility(true));await tick(page,600000);
  await page.evaluate(()=>window.__promoVisibility(false));assert.equal(await visible(page),false,'background time was credited');
  await tick(page,1000);assert.equal(await visible(page),true,'banner absent at 30 foreground seconds with legacy seen/dismissed keys');
  assert.equal(await views(page),1);
  assert.equal(await page.locator('[data-promo-banner]').evaluate(element=>{const r=element.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&!!document.elementFromPoint(r.left+20,r.top+20)?.closest('[data-promo-banner]');}),true,'desktop banner is obscured or offscreen');
  const phone=page.locator('[data-form] input[name=phone]').first();await phone.focus();assert.equal(await visible(page),false,'form focus did not hide banner');
  await phone.evaluate(element=>element.blur());await page.waitForTimeout(20);assert.equal(await visible(page),true,'banner did not return after form blur');
  await page.evaluate(()=>{const d=document.createElement('dialog');d.id='promo-qa-blocker';document.body.append(d);d.showModal();});
  await page.waitForTimeout(20);assert.equal(await visible(page),false,'open dialog did not hide banner');
  await page.evaluate(()=>{document.querySelector('#promo-qa-blocker').close();document.querySelector('#promo-qa-blocker').remove();});
  await page.waitForTimeout(20);assert.equal(await visible(page),true,'banner did not return after dialog closed');assert.equal(await views(page),1,'temporary hide created duplicate impressions');
  await page.reload();await page.locator('[data-nr-stop]').first().waitFor({state:'attached'});await tick(page,30000);
  assert.equal(await visible(page),true,'session view flag wrongly suppressed banner after reload');assert.equal(await views(page),0,'same campaign impression recorded twice in one session');
  await page.locator('[data-promo-dismiss]').click();await tick(page,60000);assert.equal(await visible(page),false,'explicit dismissal did not suppress banner');
  await page.reload();await page.locator('[data-nr-stop]').first().waitFor({state:'attached'});await tick(page,30000);assert.equal(await visible(page),false,'7-day dismissal did not survive reload');
  await page.locator('[data-promo-open=menu]').first().click();assert.equal(await page.locator('#naina-promo').evaluate(d=>d.open),true,'manual entry was blocked by dismissal');await page.locator('[data-nr-close]').click();
  assert.deepEqual(errors,[]);await context.close();console.log('DESKTOP_30S_LEGACY_RESTORE_RELOAD_DISMISS_OK');

  const blocked=await desktop(true);await tick(blocked.page,30000);assert.equal(await visible(blocked.page),true);await blocked.page.locator('[data-promo-dismiss]').click();await tick(blocked.page,60000);assert.equal(await visible(blocked.page),false,'blocked storage lost in-memory dismissal');assert.deepEqual(blocked.errors,[]);await blocked.context.close();console.log('BLOCKED_STORAGE_DISMISS_OK');

  const lead=await desktop();await tick(lead.page,30000);assert.equal(await visible(lead.page),true);await lead.page.evaluate(()=>document.dispatchEvent(new CustomEvent('ghge:lead-sent')));await tick(lead.page,60000);assert.equal(await visible(lead.page),false,'successful lead did not suppress banner');assert.deepEqual(lead.errors,[]);await lead.context.close();console.log('LEAD_SUPPRESSION_OK');
} finally { await browser.close(); }
