// Calculator page. Model bar → catalogue; options drawer → recalculate + replay the build; rolling price → quote.
import { estimate, normalizeSelection } from './quote-engine.mjs';
import { createAssemblyPlayer } from './assembly-viewer.mjs?v=page2';
import { createConstructionPlan } from './construction-plan.mjs';
import { createStageScale } from './stage-scale.mjs';

const root = document.querySelector('[data-cp]');
const dataNode = document.querySelector('#house-calculator-data');
if (root && dataNode) {
  const data = JSON.parse(dataNode.textContent);
  const T = data.text, P = data.page;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const locale = data.lang === 'ka' ? 'ka-GE' : data.lang === 'ru' ? 'ru-RU' : 'en-GB';
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const dim = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const number = (v) => fmt.format(Math.round(v)).replace(/ | /g, ' ');
  const money = (r) => (r ? `${number(r[0])}${r[0] !== r[1] ? `–${number(r[1])}` : ''} GEL` : T.quoted);
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
  const plural = (n, forms) => forms[data.lang === 'ru' ? (n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 1 : 2) : n === 1 ? 0 : 1];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const drawerMode = matchMedia('(max-width: 1099px)');
  const models = new Map(data.models.map((m) => [m.id, m]));
  const OPTIONS = ['foundation', 'assembly', 'roof', 'treatment', 'terrace', 'insulation', 'utilities'];
  const DEFAULTS = { assembly: true, foundation: true, roof: true };
  const m2 = data.units.m2 || 'm²';

  const el = {
    header: $('header.top'), side: $('.cp-side'), stage: $('.cp-stage'), info: $('.cp-info'), modelBar: $('[data-cp-catalog-open]'),
    options: $('[data-cp-options]'), scrim: $('[data-cp-scrim]'), openBtn: $('[data-cp-options-open]'), video: $('[data-cp-video]'),
    location: $('[data-qc-location]'), lines: $('[data-cp-lines]'), total: $('[data-cp-total]'),
    catalog: $('#cp-catalog'), quote: $('#cp-quote'), form: $('#cp-quote .lead-form'), stageInput: $('[data-qc-stage]'),
  };
  const inputs = Object.fromEntries($$('[data-qc-option]').map((i) => [i.dataset.qcOption, i]));
  const drafts = new Map();
  const initialId = new URLSearchParams(location.search).get('house');
  let model = models.get(initialId) || data.models[0];
  let draft = normalizeSelection(model, DEFAULTS);
  let applied = { ...draft };
  let result, built = false, optionsOpen = false, calcPending = false;
  // Desktop visitors from the menu (no house in the address) start in the catalogue.
  let picking = !models.has(initialId) && !drawerMode.matches;
  let plan = createConstructionPlan(applied);

  function track(event, extra = {}) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...extra, model: model.id, source: 'calculator_page' });
  }

  // ---------- rolling digits (fuel-pump wheels) ----------
  const group = (new Intl.NumberFormat(locale).formatToParts(10000).find((p) => p.type === 'group')?.value || ' ').replace(/ | /g, ' ');
  function createWheel() {
    const node = document.createElement('span'); node.className = 'odo-num';
    let cols = [];
    function build(n) {
      node.replaceChildren(); cols = [];
      for (let i = n - 1; i >= 0; i--) {
        const d = document.createElement('span'); d.className = 'odo-d';
        const reel = document.createElement('span'); reel.className = 'odo-reel';
        reel.innerHTML = [...'01234567890'].map((x) => `<span>${x}</span>`).join('');
        d.append(reel); node.append(d); cols.unshift({ d, reel });
        if (i > 0 && i % 3 === 0) { const s = document.createElement('span'); s.className = 'odo-sep'; s.textContent = group; node.append(s); cols[0].sep = s; }
      }
    }
    function set(v) {
      v = Math.max(0, v);
      let lower = 0;
      cols.forEach(({ d, reel, sep }, i) => {
        // A wheel turns only while the wheel below it rolls from 9 to 0, like a mechanical counter.
        const pos = i === 0 ? v % 10 : Math.floor(v / 10 ** i) % 10 + Math.max(0, lower - 9);
        lower = pos;
        reel.style.transform = `translateY(${(-pos * 100 / 11).toFixed(3)}%)`;
        const lead = i > 0 && v < 10 ** i - 0.5;
        d.classList.toggle('is-lead', lead); sep?.classList.toggle('is-lead', lead);
      });
    }
    return { node, build, set, size: () => cols.length };
  }
  const odo = { low: createWheel(), high: createWheel(), from: [0, 0], raf: 0 };
  const dash = document.createElement('span'); dash.className = 'odo-dash'; dash.textContent = '–';
  const cur = document.createElement('span'); cur.className = 'odo-cur'; cur.textContent = 'GEL';
  function showTotal(low, high, animate) {
    cancelAnimationFrame(odo.raf);
    if (!(low > 0)) { el.total.textContent = T.pricesPending; odo.from = [0, 0]; return; }
    const same = Math.round(low) === Math.round(high);
    const digits = (v) => String(Math.round(Math.max(v, 1))).length;
    const [a, b] = odo.from;
    odo.low.build(Math.max(digits(low), digits(a))); odo.high.build(Math.max(digits(high), digits(b)));
    el.total.replaceChildren(odo.low.node, ...(same ? [] : [dash, odo.high.node]), cur);
    el.total.setAttribute('aria-label', money([low, high]));
    const start = performance.now(), dur = animate && !reduced.matches ? 1200 : 0;
    const step = (now) => {
      const u = dur ? Math.min(1, (now - start) / dur) : 1, e = 1 - (1 - u) ** 3;
      odo.low.set(a + (low - a) * e); odo.high.set(b + (high - b) * e);
      if (u < 1) odo.raf = requestAnimationFrame(step); else odo.from = [low, high];
    };
    step(start);
  }

  // ---------- 3D player and stage scale ----------
  const scale = createStageScale($('[data-qc-stage-track]'), $('[data-qc-stage-belt]'), el.stageInput, (p) => { player.stop(true); player.jump(p); });
  const stateBox = $('[data-qc-build-state]');
  const say = (text) => { stateBox.hidden = !text; stateBox.textContent = text || ''; };
  let sayTimer;
  const player = createAssemblyPlayer(el.video, {
    onPlayback(state) {
      clearTimeout(sayTimer);
      el.video.setAttribute('aria-label', state === 'playing' || state === 'loading' ? T.tapPause : T.tapResume);
      say(state === 'paused' ? T.pausedNote : state === 'loading' ? T.motionLoading : '');
    },
    onMode(mode) { $('[data-qc-home]').disabled = mode === 'fallback'; $('[data-orbit-canvas]').tabIndex = mode === 'fallback' ? -1 : 0; },
    onStage() {},
    onComplete() { sayTimer = setTimeout(() => say(''), 1200); if (calcPending) promoReady(); },
    onFrame(progress, part) {
      const label = part === 'cutaway' ? T.parts.cutaway : T.stageNames[plan.current(progress)];
      el.stageInput.value = (progress * 100).toFixed(1);
      el.stageInput.style.setProperty('--qc-progress', `${progress * 100}%`);
      el.stageInput.setAttribute('aria-valuetext', label);
      $('[data-qc-stage-label]').textContent = label;
      scale.draw(progress);
    },
    onError() { say(T.motionError); },
  });
  function setStages() {
    plan = createConstructionPlan(applied);
    scale.setStages(plan.stages.map((s) => ({ ...s, name: T.stageNames[s.id] })));
    $('[data-qc-cutaway]').disabled = !applied.assembly;
  }

  // ---------- model ----------
  function promoReady() { calcPending = false; document.body.dataset.promoReady = 'true'; }
  function setPicking(on) {
    picking = on; root.classList.toggle('is-picking', on);
    [el.info, el.options].forEach((n) => { n.inert = on; });
    renderModelBar();
  }
  function renderModelBar() {
    if (picking) {
      $('[data-cp-model-name]').textContent = P.pick; $('[data-cp-model-meta]').textContent = P.pickHint;
      $('[data-cp-model-price]').textContent = ''; return;
    }
    $('[data-cp-model-name]').textContent = model.name;
    $('[data-cp-model-meta]').textContent = `${dim.format(model.area)} ${m2} · ${dim.format(model.w)}×${dim.format(model.d)} ${data.units.m}`;
    $('[data-cp-model-price]').textContent = model.kitPrice ? `${number(model.kitPrice)} GEL` : T.quoted;
    const thumb = $('[data-cp-model-thumb]'); thumb.src = model.thumb;
  }
  function setModel(id, { preset } = {}) {
    drafts.set(model.id, { ...draft });
    model = models.get(id);
    draft = normalizeSelection(model, { ...(drafts.get(id) || DEFAULTS), ...preset });
    applied = { ...draft }; built = false;
    $('[data-qc-image]').src = model.image; $('[data-qc-image]').alt = model.name;
    setStages();
    player.configure(model.id, model.assemblyBase, model.backdrop, model, applied); player.still();
    renderModelBar(); renderDraft(); renderResult(true);
    const url = new URL(location.href); url.searchParams.set('house', model.id); history.replaceState(history.state, '', url);
  }

  // ---------- options ----------
  function renderDraft() {
    draft = normalizeSelection(model, draft);
    for (const [key, input] of Object.entries(inputs)) input.checked = draft[key];
    const terrace = model.rooms.some(([k]) => k === 'terrace');
    inputs.terrace.disabled = terrace; inputs.utilities.disabled = !draft.assembly;
    $('[data-qc-label=terrace]').textContent = terrace ? T.terraceIncluded : T.terrace;
    $('[data-qc-note=terrace]').textContent = terrace ? T.included : T.terraceNote;
    $('[data-qc-note=utilities]').textContent = draft.assembly ? T.utilitiesNote : T.utilitiesDisabled;
    el.location.value = draft.location;
    const other = draft.location === 'other';
    $('[data-cp-address-wrap]').hidden = !other;
    $('[data-cp-address]').value = draft.address || '';
    $('[data-cp-count]').textContent = fill(P.optionsCount, { n: OPTIONS.filter((k) => draft[k]).length });
    for (const key of OPTIONS) {
      const line = estimate(model, { ...draft, [key]: true, assembly: ['assembly', 'utilities'].includes(key) ? true : draft.assembly }, data.config, data.assemblyPct).rows.find((r) => r.id === key);
      $(`[data-qc-rate="${key}"]`).textContent = line?.included ? T.included : line?.range ? `${key === 'assembly' ? '' : '+ '}${money(line.range)}` : T.quoted;
    }
  }
  const lockTargets = () => [el.header, el.modelBar, el.stage, el.info].filter(Boolean);
  function openOptions() {
    if (!drawerMode.matches) { inputs.foundation.focus({ preventScroll: true }); return; }
    if (optionsOpen) return;
    optionsOpen = true; draft = { ...applied }; renderDraft();
    el.options.classList.add('is-open'); el.scrim.hidden = false; requestAnimationFrame(() => el.scrim.classList.add('is-on'));
    lockTargets().forEach((n) => { n.inert = true; });
    el.openBtn.setAttribute('aria-expanded', 'true'); document.documentElement.classList.add('cp-lock');
    el.options.querySelector('.cp-options-list').scrollTop = 0;
    requestAnimationFrame(() => $('[data-cp-options-back]').focus({ preventScroll: true }));
  }
  function closeOptions({ focus = true } = {}) {
    if (!optionsOpen) return;
    optionsOpen = false;
    el.options.classList.remove('is-open'); el.scrim.classList.remove('is-on');
    setTimeout(() => { if (!optionsOpen) el.scrim.hidden = true; }, 300);
    lockTargets().forEach((n) => { n.inert = false; });
    el.openBtn.setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('cp-lock');
    if (focus) el.openBtn.focus({ preventScroll: true });
  }
  function apply() {
    const next = normalizeSelection(model, draft);
    const strip = ({ address, ...rest }) => rest;
    const changed = JSON.stringify(strip(next)) !== JSON.stringify(strip(applied));
    applied = next; draft = { ...next };
    setStages(); renderResult(true);
    calcPending = true; setTimeout(() => { if (calcPending) promoReady(); }, 15000);
    if (!built) { built = true; player.setSelection(applied); player.play(); }
    else if (changed) player.setSelection(applied, { animate: true });
    track('calculator_calculate', { options: { ...applied } });
  }
  const done = () => { closeOptions(); apply(); };

  // ---------- result ----------
  function renderResult(animate) {
    result = estimate(model, applied, data.config, data.assemblyPct);
    $('[data-cp-count-badge]').textContent = OPTIONS.filter((k) => applied[k]).length;
    $('[data-qc-total-label]').textContent = !result.complete ? T.subtotal : result.demo ? T.total : T.realTotal;
    $('[data-qc-time]').textContent = result.days ? `${Math.ceil(result.days[0] / 7)}–${Math.ceil(result.days[1] / 7)} ${T.weeks}` : T.timeUnknown;
    el.lines.replaceChildren(...result.rows.map((row) => {
      const li = document.createElement('li');
      const name = document.createElement('span'); name.textContent = row.included ? T.terraceIncluded : row.id === 'delivery' ? `${T.delivery} · ${applied.location === 'other' && applied.address ? applied.address : T.places[applied.location]}` : T[row.id];
      const val = document.createElement('b'); val.textContent = row.included ? T.included : money(row.range);
      li.append(name, val); return li;
    }));
    showTotal(result.low, result.high, animate);
    writeConfiguration();
  }
  function writeConfiguration() {
    if (!result || !el.form) return;
    const config = { model: model.id, options: { ...applied }, currency: 'GEL', demonstration: result.demo, estimate: { low: result.low, high: result.high, complete: result.complete }, days: result.days, lines: result.rows.map((r) => ({ id: r.id, low: r.range?.[0] ?? null, high: r.range?.[1] ?? null, included: r.included })) };
    const summary = `${model.name}, ${dim.format(model.area)} ${m2}; ${money([result.low, result.high])}; ${T.delivery}: ${T.places[applied.location]}${applied.location === 'other' && applied.address ? ` (${applied.address})` : ''}; ${result.rows.map((r) => `${r.included ? T.terraceIncluded : T[r.id]}: ${r.included ? T.included : money(r.range)}`).join('; ')}`;
    const f = el.form.elements;
    f.namedItem('model').value = model.id; f.namedItem('intent').value = T.quoteIntent;
    f.namedItem('configuration').value = JSON.stringify(config); f.namedItem('configurationSummary').value = summary;
  }

  // ---------- catalogue ----------
  const prices = data.models.map((m) => m.kitPrice).filter(Boolean), areas = data.models.map((m) => m.area);
  const bounds = {
    price: [Math.floor(Math.min(...prices) / 1000) * 1000, Math.max(Math.ceil(Math.max(...prices) / 1000) * 1000, Math.floor(Math.min(...prices) / 1000) * 1000 + 1000), 500],
    area: [Math.min(10, Math.floor(Math.min(...areas))), Math.max(80, Math.ceil(Math.max(...areas))), 1],
  };
  const filter = { price: bounds.price.slice(0, 2), area: bounds.area.slice(0, 2), year: false };
  const TAGS = [[bounds.area[0], 35], [30, 50], [50, 80]];
  const ranges = Object.fromEntries($$('[data-cp-range]', el.catalog).map((f) => [f.dataset.cpRange, { f, lo: $('[data-cp-min]', f), hi: $('[data-cp-max]', f), out: $('[data-cp-range-out]', f), fill: $('[data-cp-range-fill]', f) }]));
  for (const [name, r] of Object.entries(ranges)) {
    const [min, max, step] = bounds[name];
    for (const i of [r.lo, r.hi]) { i.min = min; i.max = max; i.step = step; }
    const sync = (moved) => {
      let a = +r.lo.value, b = +r.hi.value;
      if (a > b) { if (moved === r.lo) a = b; else b = a; r.lo.value = a; r.hi.value = b; }
      filter[name] = [a, b]; drawRange(name);
      if (name === 'area') syncTags();
      renderCards();
    };
    r.lo.addEventListener('input', () => sync(r.lo)); r.hi.addEventListener('input', () => sync(r.hi));
  }
  function drawRange(name) {
    const r = ranges[name], [min, max] = bounds[name], [a, b] = filter[name];
    r.lo.value = a; r.hi.value = b;
    r.fill.style.left = `${((a - min) / (max - min)) * 100}%`; r.fill.style.right = `${100 - ((b - min) / (max - min)) * 100}%`;
    r.out.textContent = name === 'price' ? `${number(a)}–${number(b)} GEL` : `${a}–${b} ${m2}`;
    r.lo.setAttribute('aria-valuetext', name === 'price' ? `${number(a)} GEL` : `${a} ${m2}`);
    r.hi.setAttribute('aria-valuetext', name === 'price' ? `${number(b)} GEL` : `${b} ${m2}`);
    r.lo.style.zIndex = a > min + (max - min) * 0.9 ? 3 : 2;
  }
  function syncTags() { $$('[data-cp-tag]', el.catalog).forEach((t, i) => t.setAttribute('aria-pressed', String(TAGS[i][0] === filter.area[0] && TAGS[i][1] === filter.area[1]))); }
  $$('[data-cp-tag]', el.catalog).forEach((tag, i) => tag.addEventListener('click', () => {
    const on = tag.getAttribute('aria-pressed') === 'true';
    filter.area = on ? bounds.area.slice(0, 2) : TAGS[i].slice();
    drawRange('area'); syncTags(); renderCards(); track('catalog_tag', { tag: i });
  }));
  const year = $('[data-cp-year]', el.catalog);
  year.addEventListener('change', () => { filter.year = year.checked; renderCards(); track('catalog_year_round', { on: year.checked }); });
  function renderCards() {
    const list = data.models.filter((m) => (!m.kitPrice || (m.kitPrice >= filter.price[0] && m.kitPrice <= filter.price[1])) && m.area >= filter.area[0] && m.area <= filter.area[1] && (!filter.year || m.yearRound));
    $('[data-cp-found]', el.catalog).textContent = fill(plural(list.length, P.found), { n: list.length });
    $('[data-cp-empty]', el.catalog).hidden = list.length > 0;
    $('[data-cp-cards]', el.catalog).replaceChildren(...list.map((m) => {
      const li = document.createElement('li');
      const current = !picking && m.id === model.id;
      li.innerHTML = `<button type="button" class="cp-card" data-cp-pick="${m.id}"${current ? ' aria-current="true"' : ''}>
        <img src="${m.thumb}" alt="" width="320" height="214" loading="lazy">
        <span class="cp-card-body"><b>${m.name}</b><span>${dim.format(m.area)} ${m2} · ${dim.format(m.w)}×${dim.format(m.d)} ${data.units.m}</span>
        <span class="cp-card-foot"><strong>${m.kitPrice ? `${number(m.kitPrice)} GEL` : T.quoted}</strong><i class="cp-badge${m.yearRound ? ' is-year' : ''}">${m.yearRound ? P.yearRoundBadge : P.seasonBadge}</i></span></span>
        <span class="cp-card-cta">${current ? P.chosen : P.choose}</span></button>`;
      return li;
    }));
  }
  el.catalog.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-cp-pick]');
    if (pick) {
      const id = pick.dataset.cpPick;
      const wasPicking = picking;
      el.catalog.close(); if (wasPicking) setPicking(false);
      if (id !== model.id || filter.year || wasPicking) setModel(id, { preset: filter.year ? { insulation: true } : undefined });
      track('calculator_model', { from: 'catalog' });
      openOptions();
    }
  });
  $('[data-cp-reset]', el.catalog).addEventListener('click', () => {
    filter.price = bounds.price.slice(0, 2); filter.area = bounds.area.slice(0, 2); filter.year = year.checked = false;
    drawRange('price'); drawRange('area'); syncTags(); renderCards();
  });
  $('[data-cp-empty-quote]', el.catalog).addEventListener('click', () => { el.catalog.close(); openQuote(); });
  function openCatalog() {
    if (optionsOpen) closeOptions({ focus: false });
    drawRange('price'); drawRange('area'); syncTags(); renderCards();
    const inline = !drawerMode.matches;
    // Desktop: the catalogue takes the middle column; phones and tablets get a full-screen layer.
    if (inline && el.catalog.parentElement !== el.stage) el.stage.append(el.catalog);
    if (!inline && el.catalog.parentElement !== document.body) document.body.append(el.catalog);
    el.catalog.classList.toggle('is-inline', inline);
    $('.cp-back', el.catalog).hidden = inline && picking;
    if (inline) el.catalog.show(); else el.catalog.showModal();
    track('catalog_open', { inline });
  }

  // ---------- quote ----------
  function openQuote() {
    if (optionsOpen) done();
    writeConfiguration();
    $('.cp-quote-sum', el.quote).hidden = picking;
    $('[data-cp-quote-img]', el.quote).src = model.thumb;
    $('[data-cp-quote-model]', el.quote).textContent = model.name;
    $('[data-cp-quote-meta]', el.quote).textContent = `${dim.format(model.area)} ${m2} · ${dim.format(model.w)}×${dim.format(model.d)} ${data.units.m}`;
    $('[data-cp-quote-price]', el.quote).textContent = result?.low > 0 ? money([result.low, result.high]) : T.pricesPending;
    el.quote.showModal(); track('calculator_enquiry');
    requestAnimationFrame(() => $('#cp-phone').focus());
  }
  if (el.form) {
    el.form.addEventListener('quote:prepare', writeConfiguration);
    const consent = document.createElement('p'); consent.className = 'qc-consent'; consent.textContent = data.consent || ''; el.form.append(consent);
  }

  // ---------- dialogs: back button, backdrop click ----------
  for (const dlg of [el.catalog, el.quote]) {
    dlg.addEventListener('click', (e) => {
      if (e.target.closest('[data-cp-close]')) { dlg.close(); return; }
      if (e.target === dlg) { const r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close(); }
    });
    dlg.addEventListener('close', () => document.documentElement.classList.toggle('cp-lock', optionsOpen));
    dlg.addEventListener('toggle', () => { if (dlg.open && !dlg.classList.contains('is-inline')) document.documentElement.classList.add('cp-lock'); });
  }

  // ---------- wiring ----------
  el.modelBar.addEventListener('click', openCatalog);
  el.openBtn.addEventListener('click', () => (optionsOpen ? done() : openOptions()));
  $('[data-cp-options-back]').addEventListener('click', done);
  $('[data-cp-apply]').addEventListener('click', () => (optionsOpen ? done() : apply()));
  el.scrim.addEventListener('click', done);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && optionsOpen && !document.querySelector('dialog[open]')) { e.preventDefault(); done(); } });
  drawerMode.addEventListener('change', () => {
    if (!drawerMode.matches && optionsOpen) closeOptions({ focus: false });
    if (el.catalog.open && el.catalog.classList.contains('is-inline') && drawerMode.matches) { el.catalog.close(); if (picking) setPicking(false); }
  });
  for (const [key, input] of Object.entries(inputs)) input.addEventListener('change', () => { draft[key] = input.checked; renderDraft(); track('calculator_option', { option: key, selected: input.checked }); });
  el.location.addEventListener('change', () => {
    draft.location = el.location.value; renderDraft();
    if (draft.location === 'other') requestAnimationFrame(() => { const a = $('[data-cp-address]'); a.focus({ preventScroll: true }); a.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'auto' : 'smooth' }); });
  });
  $('[data-cp-address]').addEventListener('input', (e) => { draft.address = e.target.value.trim(); });
  $('[data-cp-quote-open]').addEventListener('click', openQuote);
  $('[data-cp-replay]').addEventListener('click', () => { built = true; player.setSelection(applied); player.play(); track('calculator_replay'); });
  $('[data-qc-home]').addEventListener('click', () => { player.stop(); player.home(); });
  $('[data-qc-cutaway]').addEventListener('click', () => {
    const btn = $('[data-qc-cutaway]'), restore = btn.getAttribute('aria-pressed') === 'true';
    player.stop(); btn.setAttribute('aria-pressed', String(!restore));
    btn.setAttribute('aria-label', restore ? P.tools.cutaway : P.tools.exterior); btn.title = btn.getAttribute('aria-label');
    if (!restore) player.cutaway();
  });

  // Stage scale: a tap jumps to the nearest stage, a drag scrubs.
  let press = null, ignoreChange = false;
  el.stageInput.addEventListener('pointerdown', (e) => { press = { id: e.pointerId, x: e.clientX, moved: false }; });
  el.stageInput.addEventListener('pointermove', (e) => { if (press?.id === e.pointerId && Math.abs(e.clientX - press.x) > 5) press.moved = true; });
  el.stageInput.addEventListener('pointerup', (e) => {
    if (!press || press.id !== e.pointerId) return;
    const click = !press.moved; press = null;
    if (click) {
      const r = el.stageInput.getBoundingClientRect();
      const p = plan.nearest((e.clientX - r.left - 10) / (r.width - 20));
      ignoreChange = true; el.stageInput.value = p * 100; player.stop(true); player.jump(p); setTimeout(() => { ignoreChange = false; }, 0);
    }
  });
  el.stageInput.addEventListener('pointercancel', () => { press = null; });
  el.stageInput.addEventListener('input', (e) => { if (press && !press.moved) return; player.stop(true); player.seek(Number(e.target.value) / 100); });
  el.stageInput.addEventListener('change', (e) => { if (ignoreChange) return; player.stop(true); player.snap(Number(e.target.value) / 100); });
  el.stageInput.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) return;
    e.preventDefault();
    const n = plan.stages.length - 1, dir = ['ArrowLeft', 'ArrowDown', 'PageDown'].includes(e.key) ? -1 : 1;
    const target = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : Math.max(0, Math.min(1, (Math.round((Number(e.target.value) / 100) * n) + dir) / n));
    player.stop(true); player.jump(target);
  });

  // ---------- start: drawer open on phones and tablets, build straight away on desktop ----------
  setStages();
  $('[data-qc-image]').src = model.image; $('[data-qc-image]').alt = model.name;
  player.configure(model.id, model.assemblyBase, model.backdrop, model, applied);
  renderDraft(); renderResult(false);
  if (picking) { setPicking(true); openCatalog(); }
  else { renderModelBar(); player.still(); if (drawerMode.matches) openOptions(); }
  track('calculator_open');
}
