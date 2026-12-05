// Quiz: four taps (purpose, size, region, timing), then the fitting model, a price range and the phone.
// One instance per page lives in the hero; buttons elsewhere lift it into a dialog and put it back on close.
import { track, attribution, markLeadSent } from './lead-utils.mjs';

const root = document.querySelector('[data-quiz]');
if (root) {
  const D = JSON.parse(root.querySelector('[data-quiz-data]').textContent);
  const T = D.t;
  const steps = [...root.querySelectorAll('.qs')];
  const bar = root.querySelector('[data-bar]');
  const label = root.querySelector('[data-step-label]');
  const back = root.querySelector('[data-back]');
  const close = root.querySelector('[data-quiz-close]');
  const dialog = document.getElementById('quiz-dialog');
  const home = root.parentElement;
  const fmt = new Intl.NumberFormat(D.locale, { maximumFractionDigits: 0 });
  const gel = (n) => fmt.format(n).replace(/\s/g, ' ');
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (o[k] ?? ''));
  const state = { purpose: root.dataset.presetPurpose || '', size: '', region: '', village: '', when: '', model: '' };
  let at = 1, started = false, opener = null;
  const byPurpose = { summer: 'elza', guests: 'naina', work: 'diogu', business: 'naina' };

  function go(n, dir = 1) {
    at = n;
    root.classList.toggle('is-back', dir < 0);
    steps.forEach((s) => s.classList.toggle('is-on', +s.dataset.step === n));
    const shown = Math.min(n, 4);
    bar.style.width = `${n >= 5 ? 100 : shown * 25}%`;
    label.textContent = n <= 4 ? fill(T.step, { n: shown }) : '';
    back.hidden = n === 1 || n === 6 || (n === 2 && root.dataset.presetPurpose && !state.fromStart);
    const cur = steps.find((s) => +s.dataset.step === n);
    if (n === 5) result();
    // Move focus with the step only once the visitor is using the quiz.
    if (started) requestAnimationFrame(() => (cur.querySelector('[aria-pressed=true], .opt, .chip, input') || cur).focus({ preventScroll: true }));
  }

  function result() {
    const id = state.size && state.size !== 'unsure' ? state.size : byPurpose[state.purpose] || 'naina';
    state.model = id;
    const kit = D.kitFrom[id];
    root.querySelector('[data-r-photo]').src = D.photos[id];
    root.querySelector('[data-r-photo]').alt = T.models[id];
    root.querySelector('[data-r-size]').textContent = T.sizes[id];
    root.querySelector('[data-r-fits]').textContent = fill(T.fits, { model: T.models[id] });
    root.querySelector('[data-r-kit]').textContent = kit ? fill(T.kitFrom, { kit: gel(kit) }) : T.onRequest;
    const round = (n) => Math.round(n / 500) * 500;
    root.querySelector('[data-r-built]').textContent = kit ? fill(T.builtRange, { lo: gel(round(kit * (1 + D.pct[0] / 100))), hi: gel(round(kit * (1 + D.pct[1] / 100))) }) : T.onRequest;
    const where = state.village || state.region;
    root.querySelector('[data-r-dlabel]').textContent = fill(T.delivery, { where: where ? `· ${where}` : '' }).trim();
    const wa = root.querySelector('[data-wa-alt]');
    if (D.wa) { wa.href = `https://wa.me/${D.wa}?text=${encodeURIComponent(summary().join('\n'))}`; wa.hidden = false; }
  }

  function summary() {
    const pick = (list, v) => (list.find(([k]) => k === v) || [, v])[1];
    return [
      document.title,
      `${T.q1} ${pick(T.purpose, state.purpose)}`,
      `${T.q2} ${pick(T.size, state.size)} → ${T.models[state.model] || ''}`,
      `${T.q3} ${[state.region, state.village].filter(Boolean).join(', ')}`,
      `${T.q4} ${pick(T.when, state.when)}`,
    ];
  }

  function choose(btn) {
    const { name, value } = btn.dataset;
    if (!started) { started = true; track('quote_start', { page: D.page, form: 'quiz' }); }
    btn.parentElement.querySelectorAll('[aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    state[name] = value;
    if (name === 'region') return;
    setTimeout(() => go(at + 1), 180);
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('.opt, .chip');
    if (b && root.contains(b)) { choose(b); return; }
    if (e.target.closest('[data-next]')) {
      state.village = root.querySelector('input[name=village]').value.trim();
      go(4);
    }
  });
  back.addEventListener('click', () => {
    let to = at - 1;
    if (to === 1 && root.dataset.presetPurpose && !state.fromStart) to = 2;
    go(Math.max(1, to), -1);
  });

  // Submit: endpoint → WhatsApp → demo. A demo or an opened chat is never counted as a sent lead.
  const form = root.querySelector('.q-result');
  const phone = form.querySelector('input[name=phone]');
  const err = form.querySelector('.q-err');
  const status = form.querySelector('[data-q-status]');
  phone.addEventListener('input', () => { phone.removeAttribute('aria-invalid'); err.textContent = ''; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if ((phone.value.match(/\d/g) || []).length < 7) { phone.setAttribute('aria-invalid', 'true'); err.textContent = T.phoneErr; phone.focus(); return; }
    const data = { page: D.page, lang: D.lang, form: 'quiz', url: location.href, phone: phone.value.trim(), purpose: state.purpose, size: state.size, model: state.model, region: state.region, village: state.village, when: state.when, ...attribution() };
    track('quote_submit', { page: D.page, form: 'quiz', model: state.model });
    const btn = form.querySelector('[data-send]');
    if (D.endpoint) {
      btn.setAttribute('aria-busy', 'true'); status.textContent = T.sending;
      try {
        const r = await fetch(D.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
        if (!r.ok) throw new Error(String(r.status));
        markLeadSent(); track('lead', { page: D.page, form: 'quiz' });
        status.textContent = ''; go(6);
      } catch { status.textContent = T.error; }
      finally { btn.removeAttribute('aria-busy'); }
      return;
    }
    if (D.wa) {
      window.open(`https://wa.me/${D.wa}?text=${encodeURIComponent([...summary(), `☎ ${data.phone}`].join('\n'))}`, '_blank', 'noopener');
      track('contact_whatsapp', { page: D.page, form: 'quiz' });
      status.textContent = T.waOpened;
      return;
    }
    status.textContent = T.demo;
  });

  // Lift into the dialog for buttons outside the hero; preset the model when the button names one.
  function open(trigger) {
    if (!dialog) return;
    opener = trigger;
    const model = trigger?.dataset.quizModel;
    if (model) {
      state.size = model; state.model = model;
      if (!state.purpose) state.purpose = { elza: 'summer', diogu: 'work', naina: 'guests' }[model];
      root.querySelectorAll('[data-name=size]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === model)));
      started = true;
      go(3);
    }
    dialog.append(root);
    close.hidden = false;
    dialog.showModal();
    track('quiz_open', { page: D.page, source: model ? 'model' : trigger?.dataset.event || 'cta' });
    requestAnimationFrame(() => (steps.find((s) => s.classList.contains('is-on')).querySelector('[aria-pressed=true], .opt, .chip, input') || root).focus());
  }
  function restore() {
    close.hidden = true;
    home.append(root);
    opener?.focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-quiz-open]');
    if (!t) return;
    e.preventDefault();
    // In the first screen the quiz is already in view: just bring it forward.
    const r = home.getBoundingClientRect();
    if (!t.dataset.quizModel && r.top > -r.height / 2 && r.bottom < innerHeight * 1.2 && home.contains(root)) { root.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    open(t);
  });
  close.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('close', restore);
  dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  if (state.purpose) { root.querySelector(`[data-name=purpose][data-value="${state.purpose}"]`)?.setAttribute('aria-pressed', 'true'); go(2); }
  else go(1);
}
