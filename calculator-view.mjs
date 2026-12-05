import { calculatorCopy } from './calculator-copy.mjs';

const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const svg = (path) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const icons = {
  close: svg('<path d="m6 6 12 12M6 18 18 6"/>'),
  chevron: svg('<path d="m6 9 6 6 6-6"/>'),
  play: svg('<path d="m9 5 11 7-11 7z"/>'),
  pause: svg('<path d="M9 5v14M15 5v14"/>'),
  check: svg('<path d="m5 12 4 4L19 6"/>'),
};

export function calculatorDialog({ c, lang, page, asset, models, calculator, site, plan, picture, formShell, field, input }) {
  const T = calculatorCopy[lang];
  const defaultModel = page === 'business' ? 'naina' : 'elza';
  const f = new Intl.NumberFormat({ ka: 'ka-GE', ru: 'ru-RU', en: 'en-GB' }[lang]);
  const data = {
    lang, text: T, units: c.units, config: calculator, assemblyPct: site.assemblyPct,
    models: models.map((m) => ({ ...m, name: c.models[m.id].name, assemblyBase: `${asset}assembly-3d/${m.id}`, image: `${asset}assembly-3d/${m.id}/preview.webp`, backdrop: `${asset}${m.id}-empty.webp` })),
  };
  const options = ['foundation', 'assembly', 'roof', 'treatment', 'terrace', 'insulation', 'utilities'];
  const rows = options.map((key) => `<label class="qc-option" data-qc-row="${key}"><input type="checkbox" data-qc-option="${key}"><span class="qc-option-text"><b data-qc-label="${key}">${T[key]}</b><small data-qc-note="${key}">${T[`${key}Note`]}</small></span><span class="qc-option-price" data-qc-rate="${key}"></span></label>`).join('');
  const fields = [
    '<input type="hidden" name="model" value=""><input type="hidden" name="configuration" value=""><input type="hidden" name="configurationSummary" value="">',
    field('qc-phone', T.phone, input('qc-phone', 'phone', { type: 'tel', hint: c.form.phoneHint, req: T.contactRequired, auto: 'tel', mode: 'tel' }), { required: true }),
    field('qc-place', T.village, input('qc-place', 'place', { hint: T.villageHint, req: T.villageRequired, auto: 'address-level2' }), { required: true }),
  ].join('');
  const form = formShell(c, lang, page, 'calculator', fields).replace(c.form.submit, T.leadCta);
  const stageTrack = `<div class="qc-timeline" data-qc-result-detail hidden><div class="qc-timeline-heading"><span>${T.time}</span><strong data-qc-time></strong></div><div class="qc-stage-controls" data-qc-stage-controls><div class="qc-stage-heading"><label for="qc-stage">${T.scrub}</label><output for="qc-stage" data-qc-stage-label>${T.parts.complete}</output></div><div class="qc-stage-track" data-qc-stage-track><input id="qc-stage" data-qc-stage type="range" min="0" max="100" value="100" step="0.1" aria-valuetext="${T.parts.complete}" style="--qc-progress:100%"><div class="qc-stage-ticks" aria-hidden="true">${Array.from({ length: 11 }, (_, i) => `<i data-qc-stage-tick style="left:${i * 10}%"></i>`).join('')}</div></div><div class="qc-stage-belt" data-qc-stage-belt aria-hidden="true"></div><div class="qc-orbit-tools"><p data-qc-orbit-hint>${T.rotateHint}</p><button type="button" class="qc-cutaway" data-qc-cutaway aria-pressed="false">${T.cutaway}</button><button class="qc-cutaway" data-qc-home type="button">${T.siteView}</button></div></div><p data-qc-parallel></p><small>${T.timeNote}</small></div>`;
  return `<dialog class="qc" id="house-calculator" aria-labelledby="qc-title" data-calculated="false" data-current="false">
    <div class="qc-shell">
      <header class="qc-header"><div><h2 id="qc-title">${T.title}</h2><p data-qc-spec></p></div><button type="button" class="qc-close" data-qc-close aria-label="${T.close}">${icons.close}</button></header>
      <div class="qc-scroll">
        <div class="qc-body">
          <div class="qc-config">
            <label class="qc-model-picker"><span>${T.model}</span><select data-qc-model>${models.map((m) => `<option value="${m.id}"${m.id === defaultModel ? ' selected' : ''}>${c.models[m.id].name} · ${f.format(m.w)} × ${f.format(m.d)} ${c.units.m}</option>`).join('')}</select></label>
            <details class="qc-options" open><summary><span>${T.options}<small data-qc-count></small></span>${icons.chevron}</summary><div class="qc-option-list"><p class="qc-kit-note">${icons.check}<span>${T.kitNote}</span></p>${rows}<div class="qc-delivery"><label for="qc-location">${T.place}</label><select id="qc-location" data-qc-location>${Object.entries(T.places).map(([v, name]) => `<option value="${v}">${name}</option>`).join('')}</select></div><button type="button" class="btn qc-calculate" data-qc-calculate aria-controls="qc-result">${T.calculate}</button></div></details>
          </div>
          <div class="qc-visual">
            <div class="qc-budget" id="qc-result" data-qc-result aria-live="polite" aria-atomic="true" hidden><p data-qc-total-label>${T.total}</p><strong class="qc-total" data-qc-total tabindex="-1"></strong><p class="qc-budget-note" data-qc-budget-note>${T.demoNote}</p><details class="qc-breakdown"><summary>${T.breakdown}${icons.chevron}</summary><dl data-qc-breakdown></dl></details></div>
            <div class="qc-toolbar"><div class="qc-tabs" role="tablist" aria-label="${T.model}"><button type="button" role="tab" id="qc-photo-tab" aria-selected="true" aria-controls="qc-photo-panel" data-qc-tab="photo">${T.photo}</button><button type="button" role="tab" id="qc-plan-tab" aria-selected="false" aria-controls="qc-plan-panel" tabindex="-1" data-qc-tab="plan">${T.plan}</button></div></div>
            <div class="qc-photo" id="qc-photo-panel" role="tabpanel" aria-labelledby="qc-photo-tab">
              <img data-qc-image src="${asset}assembly-3d/${defaultModel}/preview.webp" width="800" height="600" alt="${esc(`${c.models[defaultModel].name} · ${T.photo}`)}">
              <canvas class="qc-3d-canvas" data-assembly-canvas width="800" height="600" aria-hidden="true" hidden></canvas>
              <div class="qc-site-backdrop" data-site-backdrop aria-hidden="true"></div>
              <canvas class="qc-orbit-canvas" data-orbit-canvas width="800" height="600" tabindex="0" role="img" aria-label="${T.rotateLabel}" hidden></canvas>
              <span class="qc-image-label">${T.photo}</span>
              <div class="qc-build-state" aria-live="polite" data-qc-build-state hidden></div>
            </div>
            <div class="qc-plan-panel" id="qc-plan-panel" role="tabpanel" aria-labelledby="qc-plan-tab" hidden>${models.map((m) => `<div data-qc-plan="${m.id}"${m.id !== defaultModel ? ' hidden' : ''}>${plan(m, c, lang)}</div>`).join('')}<p>${T.planNote}</p></div>
            ${stageTrack}
            <div class="qc-caption" data-qc-result-detail hidden><p data-qc-visual-note hidden></p><button class="qc-replay" type="button" data-qc-replay><span data-qc-icon="play" aria-hidden="true">${icons.play}</span><span data-qc-icon="pause" aria-hidden="true" hidden>${icons.pause}</span><span data-qc-playback-label>${T.replay}</span></button></div>
            <div class="qc-selected"><b>${T.selection}</b><p data-qc-selection></p></div>
            <section class="qc-enquiry" id="qc-enquiry" aria-labelledby="qc-enquiry-title" hidden><h3 id="qc-enquiry-title">${T.leadTitle}</h3><p>${T.leadNote}</p>${form}</section>
          </div>
        </div>
      </div>
      <footer class="qc-footer"><div><span data-qc-footer-label>${T.options}</span><strong data-qc-footer-total></strong></div><button type="button" class="btn" data-qc-enquire aria-controls="qc-result">${T.calculate}</button></footer>
    </div>
  </dialog><script type="application/json" id="house-calculator-data">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;
}
