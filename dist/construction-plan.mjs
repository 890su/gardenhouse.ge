const clamp = value => Math.max(0, Math.min(1, value));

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
