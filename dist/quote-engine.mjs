// Pure estimate logic, shared by the interface and Node verification.
const validRange = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n) && n >= 0) && v[1] >= v[0];
export function normalizeSelection(model, input = {}) {
  const selection = { assembly: false, foundation: false, roof: false, treatment: false, terrace: false, insulation: false, utilities: false, location: 'batumi', ...input };
  for (const key of ['assembly', 'foundation', 'roof', 'treatment', 'terrace', 'insulation', 'utilities']) selection[key] = !!selection[key];
  if (!['batumi', 'tbilisi', 'other'].includes(selection.location)) selection.location = 'other';
  if (model.rooms.some(([key]) => key === 'terrace')) selection.terrace = true;
  if (!selection.assembly) selection.utilities = false;
  return selection;
}
export function estimate(model, input, config, assemblyPct = [15, 20]) {
  const selection = normalizeSelection(model, input);
  const demo = config.demo === true;
  const rates = (demo ? config.demoRates : config.confirmedRates) || {};
  const price = demo ? config.demoKitPrices?.[model.id] : model.price;
  const rows = [];
  const add = (id, range, included = false) => rows.push({ id, range: included ? [0, 0] : validRange(range) ? range : null, included });
  const knownPrice = Number.isFinite(price) && price > 0;
  add('kit', knownPrice ? [price, price] : null);
  if (selection.assembly) add('assembly', knownPrice ? assemblyPct.map((n) => price * n / 100) : null);
  for (const key of ['foundation', 'roof', 'treatment', 'terrace', 'insulation', 'utilities']) {
    if (!selection[key]) continue;
    const included = key === 'terrace' && model.rooms.some(([room]) => room === 'terrace');
    const area = model.rooms.filter(([room]) => room !== 'terrace').reduce((n, [, size]) => n + size, 0);
    add(key, key === 'insulation' && validRange(rates.insulationPerM2) ? rates.insulationPerM2.map((n) => n * area) : rates[key], included);
  }
  add('delivery', rates.delivery?.[selection.location]);
  const low = rows.reduce((sum, row) => sum + (row.range?.[0] || 0), 0);
  const high = rows.reduce((sum, row) => sum + (row.range?.[1] || 0), 0);
  const complete = rows.every((row) => row.range !== null);
  let days = null;
  if (demo) {
    const schedule = config.demoDays || {};
    const production = model.stock ? schedule.stock : schedule.production;
    const delivery = (model.stock ? schedule.localDelivery : schedule.delivery)?.[selection.location];
    const foundation = selection.foundation ? schedule.foundation : [0, 0];
    const assembly = selection.assembly ? schedule.assembly : [0, 0];
    const extras = ['roof', 'treatment', 'terrace', 'insulation', 'utilities'].filter((key) => selection.assembly && selection[key] && !(key === 'terrace' && model.rooms.some(([room]) => room === 'terrace'))).map((key) => schedule[key]);
    if ([production, delivery, foundation, assembly, ...extras].every(validRange)) {
      days = [0, 1].map((i) => Math.max(production[i] + delivery[i], foundation[i]) + assembly[i] + extras.reduce((n, range) => n + range[i], 0));
    }
  }
  return { selection, demo, rows, low, high, complete, days };
}
