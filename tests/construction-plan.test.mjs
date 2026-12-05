import test from 'node:test';
import assert from 'node:assert/strict';
import { createConstructionPlan } from '../dist/construction-plan.mjs';
test('kit only is a stationary scene, selected work adds its own stages', () => {
  const kit = createConstructionPlan();
  assert.deepEqual(kit.stages.map(s => s.id), ['kit']);
  assert.equal(kit.duration, 0); assert.equal(kit.nearest(.8), 0);
  assert.deepEqual(createConstructionPlan({assembly:true}).stages.map(s => s.id), ['kit','floor','walls','roof','joinery']);
  assert.deepEqual(createConstructionPlan({foundation:true,treatment:true}).stages.map(s => s.id), ['kit','foundation','treatment']);
});
test('weighted playback runs at triple source speed and scrubbing round trips', () => {
  const plan = createConstructionPlan({foundation:true,assembly:true,roof:true,treatment:true});
  assert.ok(Math.abs(plan.duration - (45+110+305+175+50+72)/90*1000) < .001);
  for (const progress of [0,.03,.16,.41,.77,.99,1]) assert.ok(Math.abs(plan.progressAt(plan.timeAt(progress))-progress)<1e-8);
  assert.equal(plan.nearest(.41), 2/6);
  assert.equal(plan.nearest(.44), 3/6);
});
