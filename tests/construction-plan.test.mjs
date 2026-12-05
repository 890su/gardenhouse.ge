import test from 'node:test';
import assert from 'node:assert/strict';
import { createConstructionPlan, constructionState, constructionChanges } from '../dist/construction-plan.mjs';
test('kit only is a stationary scene, selected work adds its own stages', () => {
  const kit = createConstructionPlan();
  assert.deepEqual(kit.stages.map(s => s.id), ['kit']);
  assert.equal(kit.duration, 0); assert.equal(kit.nearest(.8), 0);
  assert.deepEqual(createConstructionPlan({assembly:true}).stages.map(s => s.id), ['kit','floor','walls','roof','joinery']);
  assert.deepEqual(createConstructionPlan({foundation:true,treatment:true}).stages.map(s => s.id), ['kit','foundation','treatment']);
});

const completed = selection => constructionState(selection, createConstructionPlan(selection), 1);
test('adding or removing roof covering preserves finished walls, floor and joinery', () => {
  const bare = completed({foundation:true,assembly:true});
  const covered = completed({foundation:true,assembly:true,roof:true});
  assert.deepEqual(constructionChanges(bare, covered), ['cover']);
  assert.deepEqual(constructionChanges(covered, bare), ['cover']);
  for (const key of ['foundation','floor','walls','structure','joinery']) assert.equal(bare[key], covered[key]);
});
test('assembly continues after the existing foundation and reverses down to it', () => {
  const foundation = completed({foundation:true});
  const house = completed({foundation:true,assembly:true,roof:true});
  assert.deepEqual(constructionChanges(foundation, house), ['floor','walls','structure','cover','joinery']);
  assert.deepEqual(constructionChanges(house, foundation), ['joinery','cover','structure','walls','floor']);
  assert.equal(foundation.foundation, 1);
  const kit = completed({});
  assert.equal(constructionChanges(kit, house)[0], 'foundation');
  assert.equal(constructionChanges(house, kit).at(-1), 'foundation');
});
test('an interrupted construction continues from its partial phase', () => {
  const house = completed({foundation:true,assembly:true});
  const partial = { ...house, walls:.43, structure:0, cover:0, joinery:0 };
  assert.deepEqual(constructionChanges(partial, house), ['walls','structure','joinery']);
});
test('weighted playback runs at triple source speed and scrubbing round trips', () => {
  const plan = createConstructionPlan({foundation:true,assembly:true,roof:true,treatment:true});
  assert.ok(Math.abs(plan.duration - (45+110+305+175+50+72)/90*1000) < .001);
  for (const progress of [0,.03,.16,.41,.77,.99,1]) assert.ok(Math.abs(plan.progressAt(plan.timeAt(progress))-progress)<1e-8);
  assert.equal(plan.nearest(.41), 2/6);
  assert.equal(plan.nearest(.44), 3/6);
});
