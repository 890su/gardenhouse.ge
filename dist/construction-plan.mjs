const clamp = value => Math.max(0, Math.min(1, value));

export const constructionOrder = ['foundation', 'floor', 'walls', 'structure', 'cover', 'joinery', 'treatment'];
export const constructionFrames = { foundation: 45, floor: 110, walls: 305, structure: 105, cover: 70, joinery: 50, treatment: 72 };

export function constructionState(selection, plan, progress) {
  const q = id => plan.amount(id, progress), roof = q('roof');
  return {
    foundation: selection.foundation ? q('foundation') : selection.assembly ? 1 : 0,
    floor: q('floor'), walls: q('walls'),
    structure: clamp(roof / (selection.roof ? .65 : 1)),
    cover: selection.roof ? clamp((roof - .65) / .35) : 0,
    joinery: q('joinery'), treatment: q('treatment'),
  };
}

export function constructionChanges(from, to) {
  // Remove later work first, then build missing work in physical order.
  return [...constructionOrder].reverse().filter(key => from[key] > to[key] + 1e-6)
    .concat(constructionOrder.filter(key => from[key] < to[key] - 1e-6));
}

export function createConstructionPlan(selection = {}) {
  const stages = [{ id: 'kit', frames: 0 }];
  if (selection.foundation) stages.push({ id: 'foundation', frames: 45 });
  if (selection.assembly) stages.push(
    { id: 'floor', frames: 110 }, { id: 'walls', frames: 305 },
    { id: 'roof', frames: selection.roof ? 175 : 105 }, { id: 'joinery', frames: 50 },
  );
  if (selection.treatment) stages.push({ id: 'treatment', frames: 72 });
  const intervals = stages.length - 1;
  let time = 0;
  for (let i = 0; i < stages.length; i++) {
    const stage = stages[i]; stage.at = intervals ? i / intervals : 0;
    stage.fromTime = time; time += stage.frames / 90 * 1000; stage.endTime = time;
  }
  const amount = (id, progress) => {
    const index = stages.findIndex(stage => stage.id === id);
    return index <= 0 ? 0 : clamp(progress * intervals - index + 1);
  };
  const timeAt = progress => {
    if (!intervals) return 0;
    const index = Math.min(intervals, Math.max(1, Math.ceil(clamp(progress) * intervals)));
    return stages[index].fromTime + amount(stages[index].id, progress) * (stages[index].endTime - stages[index].fromTime);
  };
  const progressAt = ms => {
    if (!intervals) return 0;
    const index = stages.findIndex((stage, i) => i && ms < stage.endTime);
    if (index < 0) return 1;
    const stage = stages[index], local = clamp((ms - stage.fromTime) / (stage.endTime - stage.fromTime));
    return (index - 1 + local) / intervals;
  };
  return {
    stages, duration: time, amount, timeAt, progressAt,
    nearest: value => intervals ? Math.round(clamp(value) * intervals) / intervals : 0,
    current: value => stages[Math.min(intervals, Math.ceil(clamp(value) * intervals - 1e-6))].id,
  };
}
