import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate } from '../dist/quote-engine.mjs';
import { models, calculator } from '../site.config.mjs';

test('confirmed mode never fills missing prices with demo rates', () => {
  const result = estimate(models[1], {}, { ...calculator, demo: false });
  assert.equal(result.demo, false);
  assert.equal(result.complete, false);
  assert.equal(result.low, 0);
  assert.equal(result.days, null);
  assert.ok(result.rows.every((row) => row.range === null));
});

test('included Elza terrace cannot be removed or charged again', () => {
  const result = estimate(models[0], { terrace: false }, calculator);
  assert.equal(result.selection.terrace, true);
  assert.deepEqual(result.rows.find((row) => row.id === 'terrace').range, [0, 0]);
  assert.equal(result.rows.find((row) => row.id === 'terrace').included, true);
});

test('unknown delivery address produces a subtotal and no completion promise', () => {
  const result = estimate(models[1], { location: 'other' }, calculator);
  assert.equal(result.complete, false);
  assert.equal(result.rows.find((row) => row.id === 'delivery').range, null);
  assert.equal(result.days, null);
  assert.ok(result.low > 0);
});

test('self-assembly cannot include internal fit-out labour', () => {
  const result = estimate(models[2], { assembly: false, utilities: true }, calculator);
  assert.equal(result.selection.utilities, false);
  assert.ok(!result.rows.some((row) => ['assembly', 'utilities'].includes(row.id)));
});

test('foundation is parallel to supply; stock changes the critical path', () => {
  const base = estimate(models[1], { assembly: true, foundation: true }, calculator);
  const noFoundation = estimate(models[1], { assembly: true, foundation: false }, calculator);
  const stocked = estimate({ ...models[1], stock: true }, { assembly: true, foundation: true }, calculator);
  assert.deepEqual(base.days, noFoundation.days);
  assert.ok(stocked.days[1] < base.days[0]);
});

test('an inverted confirmed tariff remains unknown', () => {
  const result = estimate({ ...models[1], price: 18000 }, { foundation: true }, { ...calculator, demo: false, confirmedRates: { foundation: [500, 300] } });
  assert.equal(result.rows.find((row) => row.id === 'foundation').range, null);
  assert.equal(result.complete, false);
});

test('default order is a kit for self assembly with no unselected labour charges', () => {
  const result = estimate(models[1], {}, calculator);
  assert.equal(result.selection.assembly, false);
  assert.equal(result.selection.foundation, false);
  assert.ok(!result.rows.some(row => ['assembly', 'foundation', 'roof', 'treatment'].includes(row.id)));
});
