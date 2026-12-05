import { estimate, normalizeSelection } from './quote-engine.mjs';
import { createAssemblyPlayer } from './assembly-viewer.mjs?v=calculate6';
import { createConstructionPlan } from './construction-plan.mjs';
import { createStageScale } from './stage-scale.mjs';

const dialog = document.querySelector('#house-calculator');
const dataNode = document.querySelector('#house-calculator-data');
if (dialog && dataNode && typeof dialog.showModal === 'function') {
  const data = JSON.parse(dataNode.textContent);
  const T = data.text;
  const $ = (selector) => dialog.querySelector(selector);
  const $$ = (selector) => [...dialog.querySelectorAll(selector)];
  const models = new Map(data.models.map((model) => [model.id, model]));
  const modelSelect = $('[data-qc-model]');
  const placeSelect = $('[data-qc-location]');
  const optionInputs = Object.fromEntries($$('[data-qc-option]').map((input) => [input.dataset.qcOption, input]));
  const form = $('.lead-form');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:900px)');
  const fmt = new Intl.NumberFormat(data.lang === 'ka' ? 'ka-GE' : data.lang === 'ru' ? 'ru-RU' : 'en-GB', { maximumFractionDigits: 0 });
  const dimension = new Intl.NumberFormat(data.lang === 'ka' ? 'ka-GE' : data.lang === 'ru' ? 'ru-RU' : 'en-GB', { maximumFractionDigits: 1 });
  const number = (value) => fmt.format(Math.round(value)).replace(/\u00a0|\u202f/g, ' ');
  const range = (values) => values ? `${number(values[0])}${values[0] !== values[1] ? `–${number(values[1])}` : ''} GEL` : T.quoted;
  const remembered = new Map();
  let model = models.get(modelSelect.value);
  let selection = normalizeSelection(model);
  let appliedSelection = normalizeSelection(model);
  let hasCalculated = false;
  let result;
  let returnFocus;
  let buildTimer;
  let building = false;
  let visibleTab = 'photo';
  let constructionPlan = createConstructionPlan(selection);
  const replayLabel = () => appliedSelection.assembly || appliedSelection.foundation || appliedSelection.treatment ? T.replay : T.inspectKit;
  const scale = createStageScale($('[data-qc-stage-track]'), $('[data-qc-stage-belt]'), $('[data-qc-stage]'), progress => { cancelBuild(false); player.jump(progress); });
  function drawStage(progress, part) {
    scale.draw(progress);
  }
  const player = createAssemblyPlayer($('.qc-photo'), {
    onPlayback(state) {
      clearTimeout(buildTimer);
      building = state === 'playing' || state === 'loading';
      const button = $('[data-qc-replay]'); button.dataset.playback = state;
      button.querySelector('[data-qc-playback-label]').textContent = building ? T.pause : state === 'paused' ? T.resume : replayLabel();
      button.querySelector('[data-qc-icon=play]').hidden = building;
      button.querySelector('[data-qc-icon=pause]').hidden = !building;
      $('.qc-photo').setAttribute('aria-label', building ? T.tapPause : T.tapResume);
      if (state === 'paused') { $('[data-qc-build-state]').hidden = false; $('[data-qc-build-state]').textContent = T.pausedNote; }
      else if (state === 'loading') { $('[data-qc-build-state]').hidden = false; $('[data-qc-build-state]').textContent = T.motionLoading; }
      else $('[data-qc-build-state]').hidden = true;
    },
    onMode(mode) {
      $('[data-qc-home]').disabled = mode === 'fallback';
      $('[data-qc-orbit-hint]').textContent = mode === 'fallback' ? T.motionError : T.rotateHint;
      $('[data-orbit-canvas]').tabIndex = mode === 'fallback' ? -1 : 0;
    },
    onStage() {},
    onComplete() {
      building = false; $('[data-qc-playback-label]').textContent = replayLabel();
      buildTimer = setTimeout(() => { $('[data-qc-build-state]').hidden = true; }, 1800);
    },
    onFrame(progress, part) {
      const label = part === 'cutaway' ? T.parts.cutaway : T.stageNames[constructionPlan.current(progress)];
      $('[data-qc-stage]').value = (progress * 100).toFixed(1);
      $('[data-qc-stage]').style.setProperty('--qc-progress', `${progress * 100}%`);
      $('[data-qc-stage]').setAttribute('aria-valuetext', label);
      $('[data-qc-stage-label]').textContent = label;
      drawStage(progress, part);
    },
    onError() { cancelBuild(); $('[data-qc-build-state]').hidden = false; $('[data-qc-build-state]').textContent = T.motionError; },
  });
  function track(event, extra = {}) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...extra, model: model.id, source: 'catalog_calculator' });
  }
  function writeConfiguration() {
    if (!result) return;
    const config = {
      model: model.id, options: { ...appliedSelection }, currency: 'GEL', demonstration: result.demo,
      estimate: { low: result.low, high: result.high, complete: result.complete }, days: result.days,
      lines: result.rows.map((row) => ({ id: row.id, low: row.range?.[0] ?? null, high: row.range?.[1] ?? null, included: row.included })),
    };
    const summary = `${model.name}; ${T.places[appliedSelection.location]}; ${result.rows.map((row) => `${row.included ? T.terraceIncluded : T[row.id]}: ${row.included ? T.included : range(row.range)}`).join('; ')}. ${result.demo ? T.demoNote : !result.complete ? T.unknown : ''}`;
    form.elements.namedItem('model').value = model.id;
    form.elements.namedItem('intent').value = T.quoteIntent;
    form.elements.namedItem('configuration').value = JSON.stringify(config);
    form.elements.namedItem('configurationSummary').value = summary;
  }
  const resultIsCurrent = () => hasCalculated && JSON.stringify(selection) === JSON.stringify(appliedSelection);
  function updateResultVisibility() {
    const current = resultIsCurrent();
    dialog.dataset.calculated = String(hasCalculated); dialog.dataset.current = String(current);
    $('[data-qc-result]').hidden = !current; $('#qc-enquiry').hidden = !current;
    $$('[data-qc-result-detail]').forEach(element => element.hidden = !hasCalculated);
    $('.qc-photo').inert = !hasCalculated;
    $('.qc-timeline-heading').hidden = !current;
    $('[data-qc-parallel]').hidden = !current;
    $('.qc-timeline>small').hidden = !current;
    $('[data-qc-footer-label]').textContent = current ? result.demo ? T.demo : !result.complete ? T.subtotal : T.realTotal : model.name;
    $('[data-qc-footer-total]').textContent = current ? result.low > 0 ? range([result.low, result.high]) : T.pricesPending : `${T.chosen}: ${Object.values(optionInputs).filter(input => input.checked).length}`;
    $('[data-qc-calculate]').textContent = hasCalculated ? T.recalculate : T.calculate;
    $('[data-qc-enquire]').textContent = current ? T.leadCta : hasCalculated ? T.recalculate : T.calculate;
    $('[data-qc-enquire]').setAttribute('aria-controls', current ? 'qc-enquiry' : 'qc-result');
  }
  function renderDraft() {
    selection = normalizeSelection(model, selection);
    for (const [key, input] of Object.entries(optionInputs)) input.checked = selection[key];
    const includedTerrace = model.rooms.some(([key]) => key === 'terrace');
    optionInputs.terrace.disabled = includedTerrace;
    optionInputs.utilities.disabled = !selection.assembly;
    $('[data-qc-label=terrace]').textContent = includedTerrace ? T.terraceIncluded : T.terrace;
    $('[data-qc-note=terrace]').textContent = includedTerrace ? T.included : T.terraceNote;
    $('[data-qc-note=utilities]').textContent = selection.assembly ? T.utilitiesNote : T.utilitiesDisabled;
    placeSelect.value = selection.location;
    const quantity = Object.values(optionInputs).filter(input => input.checked).length;
    $('[data-qc-count]').textContent = `${T.chosen}: ${quantity}`;
    $('[data-qc-spec]').textContent = `${model.name} · ${dimension.format(model.w)} × ${dimension.format(model.d)} ${data.units.m} · ${model.wall} ${data.lang === 'ru' ? 'мм' : data.lang === 'ka' ? 'მმ' : 'mm'} · ${model.stock ? T.stock : T.order}`;
    for (const key of Object.keys(optionInputs)) {
      const line = estimate(model, { ...selection, [key]: true, assembly: ['assembly', 'utilities'].includes(key) ? true : selection.assembly }, data.config, data.assemblyPct).rows.find(row => row.id === key);
      $(`[data-qc-rate="${key}"]`).textContent = line?.included ? T.included : line?.range ? `${key === 'assembly' ? '' : '+ '}${range(line.range)}` : T.quoted;
    }
    updateResultVisibility();
  }
  function renderResult() {
    result = estimate(model, appliedSelection, data.config, data.assemblyPct);
    constructionPlan = createConstructionPlan(appliedSelection);
    scale.setStages(constructionPlan.stages.map(stage => ({ ...stage, name: T.stageNames[stage.id] })));
    $('[data-qc-cutaway]').disabled = !appliedSelection.assembly;
    const total = result.low > 0 ? range([result.low, result.high]) : T.pricesPending;
    const label = !result.complete ? T.subtotal : result.demo ? T.total : T.realTotal;
    $('[data-qc-total]').textContent = total;
    $('[data-qc-footer-total]').textContent = total;
    $('[data-qc-total-label]').textContent = label;
    $('[data-qc-footer-label]').textContent = result.demo ? T.demo : label;
    $('[data-qc-budget-note]').textContent = [result.demo ? T.demoNote : '', !result.complete ? T.unknown : ''].filter(Boolean).join(' ');
    $('[data-qc-time]').textContent = result.days ? `${Math.ceil(result.days[0] / 7)}–${Math.ceil(result.days[1] / 7)} ${T.weeks}` : T.timeUnknown;
    $('[data-qc-parallel]').textContent = !appliedSelection.assembly ? T.kitOnly : appliedSelection.foundation ? T.parallel : `${T.production}: ${model.stock ? T.stock : T.productionValue}`;
    $('[data-qc-selection]').textContent = [model.name, T.kit, ...Object.keys(optionInputs).filter(key => appliedSelection[key]).map(key => key === 'terrace' && model.rooms.some(([room])=>room==='terrace') ? T.terraceIncluded : T[key])].join(' · ');
    $('[data-qc-breakdown]').replaceChildren(...result.rows.map(row => {
      const wrapper = document.createElement('div');
      const dt = document.createElement('dt'); dt.textContent = row.included ? T.terraceIncluded : T[row.id];
      const dd = document.createElement('dd'); dd.textContent = row.included ? T.included : range(row.range);
      wrapper.append(dt, dd); return wrapper;
    }));
    writeConfiguration(); updateResultVisibility();
  }
  function calculate() {
    appliedSelection = normalizeSelection(model, selection); selection = { ...appliedSelection };
    hasCalculated = true; renderResult(); setTab('photo', false, false);
    if (mobile.matches) $('.qc-options').open = false;
    $('[data-qc-result]').scrollIntoView({ behavior: 'instant', block: 'start' });
    $('[data-qc-total]').focus({ preventScroll: true });
    player.setSelection(appliedSelection, { animate: true });
    track('calculator_calculate', { options: { ...appliedSelection } });
  }
  function renderModel() {
    modelSelect.value = model.id;
    const image = $('[data-qc-image]');
    image.src = model.image;
    image.alt = model.name;
    hasCalculated = false; result = undefined; appliedSelection = normalizeSelection(model);
    constructionPlan = createConstructionPlan(appliedSelection);
    scale.setStages(constructionPlan.stages.map(stage => ({ ...stage, name: T.stageNames[stage.id] })));
    player.configure(model.id, model.assemblyBase, model.backdrop, model, appliedSelection);
    $$('[data-qc-plan]').forEach((el) => { el.hidden = el.dataset.qcPlan !== model.id; });
    renderDraft();
  }
  function cancelBuild(resetFrame = true) {
    clearTimeout(buildTimer);
    player.stop(!resetFrame);
    building = false;
    $('.qc-photo').classList.remove('is-building');
    $('[data-qc-build-state]').hidden = true;
    $('[data-qc-playback-label]').textContent = replayLabel();
    $('[data-qc-cutaway]').setAttribute('aria-pressed', 'false');
    $('[data-qc-cutaway]').textContent = T.cutaway;
    if (resetFrame) {
      const progress = constructionPlan.stages.length === 1 ? 0 : 1;
      $('[data-qc-stage]').value = progress * 100;
      $('[data-qc-stage]').style.setProperty('--qc-progress', `${progress * 100}%`);
      const label = T.stageNames[constructionPlan.current(progress)];
      $('[data-qc-stage]').setAttribute('aria-valuetext', label);
      $('[data-qc-stage-label]').textContent = label;
      drawStage(progress);
    }
    $$('[data-qc-phase]').forEach((phase) => phase.classList.remove('is-active'));
  }
  function setTab(tab, focus = false, stop = true) {
    if (stop && hasCalculated) cancelBuild(false); visibleTab = tab;
    $$('[data-qc-tab]').forEach((button) => {
      const active = button.dataset.qcTab === tab;
      button.setAttribute('aria-selected', String(active)); button.tabIndex = active ? 0 : -1;
      if (active && focus) button.focus();
    });
    $('#qc-photo-panel').hidden = tab !== 'photo'; $('#qc-plan-panel').hidden = tab !== 'plan';
    $('[data-qc-visual-note]').hidden = true;
    $('[data-qc-stage-controls]').hidden = tab !== 'photo';
  }
  function show(modelId, trigger, historyMode = 'push') {
    if (document.querySelector('dialog[open]:not(#house-calculator)')) return;
    if (!models.has(modelId)) return;
    if (model) remembered.set(model.id, { ...selection });
    model = models.get(modelId); selection = normalizeSelection(model, remembered.get(modelId));
    renderModel(); cancelBuild();
    if (!dialog.open) {
      returnFocus = trigger || document.activeElement;
      $('.qc-options').open = true;
      $('.qc-scroll').scrollTop = 0;
      setTab('photo'); dialog.showModal(); document.body.classList.add('qc-open');
      $('#qc-title').tabIndex = -1; $('#qc-title').focus({ preventScroll: true });
      if (historyMode === 'push') {
        const url = new URL(location.href); url.searchParams.set('house', model.id);
        history.pushState({ ...history.state, houseCalculator: true }, '', url);
      }
      track('calculator_open');
    }
  }
  function dismiss() {
    if (history.state?.houseCalculator) history.back();
    else {
      const url = new URL(location.href); url.searchParams.delete('house'); history.replaceState(history.state, '', url);
      dialog.close();
    }
  }
  document.querySelectorAll('[data-quote-model]').forEach((trigger) => trigger.addEventListener('click', (event) => { event.preventDefault(); show(trigger.dataset.quoteModel, trigger); }));
  $('[data-qc-close]').addEventListener('click', dismiss);
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('click', (event) => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dismiss(); } });
  dialog.addEventListener('close', () => { cancelBuild(); document.body.classList.remove('qc-open'); remembered.set(model.id, { ...selection }); returnFocus?.focus?.({ preventScroll: true }); });
  window.addEventListener('popstate', () => { const id = new URLSearchParams(location.search).get('house'); if (models.has(id)) show(id, null, 'none'); else if (dialog.open) dialog.close(); });
  modelSelect.addEventListener('change', () => {
    cancelBuild(); remembered.set(model.id, { ...selection }); model = models.get(modelSelect.value); selection = normalizeSelection(model, remembered.get(model.id)); renderModel();
    const url = new URL(location.href); url.searchParams.set('house', model.id); history.replaceState(history.state, '', url);
    $('.qc-options').open = true; $('.qc-scroll').scrollTop = 0;
    track('calculator_model');
  });
  for (const [key, input] of Object.entries(optionInputs)) {
    input.addEventListener('change', () => { selection[key] = input.checked; renderDraft(); track('calculator_option', { option: key, selected: selection[key] }); });
  }
  placeSelect.addEventListener('change', () => { selection.location = placeSelect.value; renderDraft(); track('calculator_delivery', { region: selection.location }); });
  let scalePress, ignoreScaleChange = false;
  const stageInput = $('[data-qc-stage]');
  stageInput.addEventListener('pointerdown', event => { scalePress = { id: event.pointerId, x: event.clientX, moved: false }; });
  stageInput.addEventListener('pointermove', event => { if (scalePress?.id === event.pointerId && Math.abs(event.clientX - scalePress.x) > 5) scalePress.moved = true; });
  stageInput.addEventListener('pointerup', event => {
    if (!scalePress || scalePress.id !== event.pointerId) return;
    const click = !scalePress.moved; scalePress = null;
    if (click) {
      const rect = stageInput.getBoundingClientRect();
      const progress = constructionPlan.nearest((event.clientX - rect.left - 10) / (rect.width - 20));
      ignoreScaleChange = true; stageInput.value = progress * 100;
      cancelBuild(false); player.jump(progress); setTimeout(() => ignoreScaleChange = false, 0);
    }
  });
  stageInput.addEventListener('pointercancel', () => { scalePress = null; });
  stageInput.addEventListener('input', (event) => {
    if (scalePress && !scalePress.moved) return;
    const progress = Number(event.target.value) / 100;
    cancelBuild(false); player.seek(progress);
  });
  $('[data-qc-stage]').addEventListener('change', (event) => {
    if (ignoreScaleChange) return;
    const progress = Number(event.target.value) / 100;
    cancelBuild(false); player.snap(progress);
  });
  $('[data-qc-stage]').addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) return;
    event.preventDefault();
    const current = Number(event.target.value) / 100;
    const direction = ['ArrowLeft', 'ArrowDown', 'PageDown'].includes(event.key) ? -1 : 1;
    const intervals = constructionPlan.stages.length - 1;
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : Math.max(0, Math.min(1, (Math.round(current * intervals) + direction) / intervals));
    cancelBuild(false); player.jump(target);
  });
  $('[data-qc-home]').addEventListener('click', () => { cancelBuild(); player.home(); track('calculator_site_view'); });
  $('[data-qc-cutaway]').addEventListener('click', () => {
    const restore = $('[data-qc-cutaway]').getAttribute('aria-pressed') === 'true';
    cancelBuild();
    if (!restore) {
      $('[data-qc-cutaway]').setAttribute('aria-pressed', 'true');
      $('[data-qc-cutaway]').textContent = T.exterior; player.cutaway();
    }
    track('calculator_cutaway', { open: !restore });
  });
  $$('[data-qc-tab]').forEach((tab) => tab.addEventListener('click', () => setTab(tab.dataset.qcTab)));
  $('.qc-tabs').addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault(); setTab(event.key === 'Home' ? 'photo' : event.key === 'End' ? 'plan' : visibleTab === 'photo' ? 'plan' : 'photo', true);
  });
  $('[data-qc-replay]').addEventListener('click', () => { if (visibleTab !== 'photo') setTab('photo'); player.toggle(); track('calculator_playback_toggle'); });
  $('[data-qc-calculate]').addEventListener('click', calculate);
  $('[data-qc-enquire]').addEventListener('click', () => {
    if (!resultIsCurrent()) { calculate(); return; }
    const scroll = $('.qc-scroll').getBoundingClientRect();
    const phone = $('#qc-phone').getBoundingClientRect();
    const place = $('#qc-place').getBoundingClientRect();
    if (form.elements.namedItem('phone').value.trim() || (phone.top >= scroll.top && place.bottom <= scroll.bottom)) {
      form.requestSubmit();
      return;
    }
    $('#qc-enquiry').scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
    $('#qc-phone').focus({ preventScroll: true }); track('calculator_enquiry');
  });
  form.addEventListener('quote:prepare', writeConfiguration);
  form.addEventListener('reset', () => queueMicrotask(writeConfiguration));
  const consent = document.createElement('p'); consent.className = 'qc-consent';
  consent.textContent = document.querySelector('.consent')?.textContent || '';
  form.append(consent);
  renderModel();
  const initialId = new URLSearchParams(location.search).get('house');
  if (models.has(initialId)) show(initialId, null, 'none');
}
