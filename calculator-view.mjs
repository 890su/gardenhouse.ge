import { calculatorCopy, calculatorPageCopy } from './calculator-copy.mjs';

// Calculator page: model bar → 3D window → stage scale → composition → rolling price → quote.
// The options drawer, catalogue and quote are layers over the page; the site header stays on top of the page.
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const svg = (path, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const icons = {
  back: svg('<path d="M15 18 9 12l6-6"/>'),
  close: svg('<path d="m6 6 12 12M6 18 18 6"/>'),
  chevron: svg('<path d="m9 6 6 6-6 6"/>'),
  check: svg('<path d="m5 12 4 4L19 6"/>'),
  sliders: svg('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
  roof: svg('<path d="M3 11 12 4l9 7"/><path d="M6 10v9h12v-9" stroke-dasharray="2 2.5"/>'),
  home: svg('<path d="M3 20h18"/><path d="M5 20v-8l7-6 7 6v8"/><path d="M10 20v-5h4v5"/>'),
  replay: svg('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/>'),
};

export function calculatorPage({ c, lang, asset, models, calculator, site, catalogMeta, formShell, field, input }) {
  const T = calculatorCopy[lang];
  const P = calculatorPageCopy[lang];
  const area = (m) => Math.round(m.rooms.reduce((n, [k, a]) => (k === 'terrace' ? n : n + a), 0) * 10) / 10;
  const data = {
    lang, text: T, page: P, units: c.units, config: calculator, assemblyPct: site.assemblyPct, consent: c.form.consent,
    models: models.map((m) => ({
      ...m, name: c.models[m.id].name, area: area(m), kitPrice: calculator.demoKitPrices?.[m.id] ?? m.price ?? null,
      yearRound: !!catalogMeta.yearRound?.[m.id],
      assemblyBase: `${asset}assembly-3d/${m.id}`, image: `${asset}assembly-3d/${m.id}/preview.webp`, thumb: `${asset}${m.id}-scene-small.webp`, backdrop: `${asset}${m.id}-empty.webp`,
    })),
  };
  const first = data.models[0];
  const options = ['foundation', 'assembly', 'roof', 'treatment', 'terrace', 'insulation', 'utilities'];
  const rows = options.map((key) => `<label class="qc-option" data-qc-row="${key}"><input type="checkbox" data-qc-option="${key}"><span class="qc-option-text"><b data-qc-label="${key}">${T[key]}</b><small data-qc-note="${key}">${T[`${key}Note`]}</small></span><span class="qc-option-price" data-qc-rate="${key}"></span></label>`).join('');
  const fields = [
    '<input type="hidden" name="model" value=""><input type="hidden" name="configuration" value=""><input type="hidden" name="configurationSummary" value="">',
    field('cp-phone', T.phone, input('cp-phone', 'phone', { type: 'tel', hint: c.form.phoneHint, req: T.contactRequired, auto: 'tel', mode: 'tel' }), { required: true }),
    field('cp-email', P.email, input('cp-email', 'email', { type: 'email', auto: 'email', mode: 'email' }), { optional: P.optional }),
    field('cp-note', P.note, `<textarea id="cp-note" name="comment" rows="3" maxlength="1000" placeholder="${esc(P.noteHint)}"></textarea>`, { optional: P.optional }),
  ].join('');
  const form = formShell(c, lang, 'calculator', 'calculator', fields).replace(`<span>${c.form.submit}</span>`, `<span>${P.send}</span>`);
  const range = (name, label, unit) => `<fieldset class="cp-range" data-cp-range="${name}"><legend class="sr-only">${label}</legend><div class="cp-range-head" aria-hidden="true"><span>${label}</span><output data-cp-range-out="${name}"></output></div>
    <div class="cp-range-track"><i data-cp-range-fill></i><input type="range" data-cp-min aria-label="${esc(`${label} ${unit} min`)}"><input type="range" data-cp-max aria-label="${esc(`${label} ${unit} max`)}"></div></fieldset>`;

  const main = `<main id="main" class="cp" data-cp>
  <h1 class="sr-only">${P.h1}</h1>
  <div class="cp-side">
    <button type="button" class="cp-model" data-cp-catalog-open aria-haspopup="dialog" aria-controls="cp-catalog">
      <img data-cp-model-thumb src="${first.thumb}" alt="" width="96" height="72">
      <span class="cp-model-text"><b data-cp-model-name>${first.name}</b><small data-cp-model-meta></small></span>
      <span class="cp-model-price"><small>${P.kitFrom}</small><b data-cp-model-price></b></span>
      <span class="cp-model-go" aria-hidden="true">${icons.chevron}</span><span class="sr-only">${P.change}</span>
    </button>
    <aside class="cp-options" id="cp-options" data-cp-options aria-labelledby="cp-options-title">
      <div class="cp-options-head">
        <button type="button" class="cp-icon-btn" data-cp-options-back aria-label="${P.back}">${icons.back}</button>
        <div><h2 id="cp-options-title">${P.options}</h2><small data-cp-count></small></div>
      </div>
      <div class="cp-options-list">
        <p class="qc-kit-note">${icons.check}<span>${T.kitNote}</span></p>
        ${rows}
        <div class="qc-delivery"><label for="qc-location">${T.place}</label><select id="qc-location" data-qc-location>${Object.entries(T.places).map(([v, name]) => `<option value="${v}">${name}</option>`).join('')}</select><div class="cp-address" data-cp-address-wrap hidden><label for="cp-address">${P.address}</label><input id="cp-address" data-cp-address type="text" placeholder="${esc(P.addressHint)}" autocomplete="street-address" maxlength="200"></div></div>
      </div>
      <div class="cp-options-foot"><button type="button" class="btn cp-apply" data-cp-apply>${P.apply}</button></div>
    </aside>
    <div class="cp-scrim" data-cp-scrim hidden></div>
  </div>
  <section class="cp-stage" aria-label="${esc(T.photo)}">
    <div class="qc-stage-controls cp-scale" data-qc-stage-controls>
      <div class="qc-stage-heading"><label for="qc-stage">${T.scrub}</label><output for="qc-stage" data-qc-stage-label>${T.parts.complete}</output></div>
      <div class="qc-stage-track" data-qc-stage-track><input id="qc-stage" data-qc-stage type="range" min="0" max="100" value="100" step="0.1" aria-valuetext="${esc(T.parts.complete)}" style="--qc-progress:100%"><div class="qc-stage-ticks" aria-hidden="true"></div></div>
      <div class="qc-stage-belt" data-qc-stage-belt aria-hidden="true"></div>
    </div>
    <div class="cp-screen">
      <div class="qc-photo cp-video" data-cp-video>
        <img data-qc-image src="${first.image}" width="800" height="600" alt="${esc(first.name)}">
        <canvas class="qc-3d-canvas" data-assembly-canvas width="800" height="600" aria-hidden="true" hidden></canvas>
        <div class="qc-site-backdrop" data-site-backdrop aria-hidden="true"></div>
        <canvas class="qc-orbit-canvas" data-orbit-canvas width="800" height="600" tabindex="0" role="img" aria-label="${esc(T.rotateLabel)}" hidden></canvas>
        <div class="qc-build-state" aria-live="polite" data-qc-build-state hidden></div>
      </div>
      <button type="button" class="cp-opt-btn" data-cp-options-open aria-controls="cp-options" aria-expanded="false">${icons.sliders}<span>${P.options}</span><b data-cp-count-badge>0</b></button>
      <div class="cp-tools">
        <button type="button" class="cp-icon-btn" data-cp-replay aria-label="${P.tools.play}" title="${P.tools.play}">${icons.replay}</button>
        <button type="button" class="cp-icon-btn" data-qc-cutaway aria-pressed="false" aria-label="${P.tools.cutaway}" title="${P.tools.cutaway}">${icons.roof}</button>
        <button type="button" class="cp-icon-btn" data-qc-home aria-label="${P.tools.home}" title="${P.tools.home}">${icons.home}</button>
      </div>
    </div>
  </section>
  <div class="cp-info">
    <section class="cp-summary" aria-label="${esc(P.composition)}">
      <ul class="cp-lines" data-cp-lines></ul>
      <p class="cp-time"><span>${T.time}</span><b data-qc-time></b></p>
    </section>
    <section class="cp-price" aria-labelledby="cp-total-label">
      <p class="cp-label" id="cp-total-label" data-qc-total-label>${T.total}</p>
      <p class="cp-total" data-cp-total aria-live="polite" aria-atomic="true"></p>
      <button type="button" class="btn cp-quote-btn" data-cp-quote-open aria-haspopup="dialog" aria-controls="cp-quote">${P.getQuote}</button>
    </section>
  </div>
</main>`;

  const dialogs = `<dialog class="cp-dialog cp-catalog" id="cp-catalog" aria-labelledby="cp-catalog-title">
  <div class="cp-dlg-head"><button type="button" class="cp-back" data-cp-close>${icons.back}<span>${P.back}</span></button><h2 id="cp-catalog-title">${P.catalog}</h2></div>
  <div class="cp-dlg-body cp-catalog-body">
    <div class="cp-filters">
      ${range('price', P.price, 'GEL')}
      ${range('area', P.area, c.units.m2 || 'm²')}
      <div class="cp-tags" role="group" aria-label="${esc(P.tagsLabel)}">${P.tags.map((label, i) => `<button type="button" class="cp-tag" data-cp-tag="${i}" aria-pressed="false">${label}</button>`).join('')}</div>
      <label class="cp-check"><input type="checkbox" data-cp-year><span>${P.yearRound}</span></label>
    </div>
    <div class="cp-results">
      <p class="cp-found" data-cp-found aria-live="polite"></p>
      <ul class="cp-cards" data-cp-cards></ul>
      <div class="cp-empty" data-cp-empty hidden><p>${P.empty}</p><div><button type="button" class="btn" data-cp-empty-quote>${P.emptyCta}</button><button type="button" class="btn btn-line" data-cp-reset>${P.reset}</button></div></div>
    </div>
  </div>
</dialog>
<dialog class="cp-dialog cp-quote" id="cp-quote" aria-labelledby="cp-quote-title">
  <div class="cp-dlg-head"><button type="button" class="cp-back" data-cp-close>${icons.back}<span>${P.back}</span></button><h2 id="cp-quote-title">${P.quoteTitle}</h2></div>
  <div class="cp-dlg-body">
    <div class="cp-quote-sum"><img data-cp-quote-img src="${first.thumb}" alt="" width="120" height="90"><div><b data-cp-quote-model></b><span data-cp-quote-meta></span><strong data-cp-quote-price></strong></div></div>
    <p class="cp-quote-lead">${P.quoteLead}</p>
    ${form}
  </div>
</dialog>
<script type="application/json" id="house-calculator-data">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;
  return { main, dialogs };
}
