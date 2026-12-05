import { createStageBelt } from './stage-belt.mjs';

export function createStageScale(track, beltElement, input, onSelect) {
  const labels = document.createElement('div'); labels.className = 'qc-stage-labels'; track.append(labels);
  const ticks = track.querySelector('.qc-stage-ticks');
  let stages = [], buttons = [], belt, progress = 0;
  function layout() {
    const occupied = [[], []], width = track.clientWidth;
    let hidden = 0;
    buttons.forEach((button, index) => {
      const row = index % 2, at = stages[index].at * (width - 20) + 10;
      button.style.maxWidth = `${Math.max(76, Math.min(140, width / 3))}px`;
      const w = button.offsetWidth;
      const left = Math.max(0, Math.min(width - w, at - w / 2));
      const fits = !occupied[row].some(([a, b]) => left < b + 12 && left + w > a - 12);
      button.style.left = `${left}px`; button.style.top = row ? '86px' : '0';
      button.style.visibility = fits ? 'visible' : 'hidden'; button.tabIndex = fits ? 0 : -1;
      if (fits) occupied[row].push([left, left + w]); else hidden++;
    });
    beltElement.hidden = !hidden;
    track.classList.toggle('has-stage-labels', stages.length > 1);
  }
  function setStages(next) {
    if (stages.map(s => s.id).join() === next.map(s => s.id).join()) return;
    stages = next; labels.replaceChildren(); ticks.replaceChildren(); beltElement.replaceChildren();
    buttons = stages.map(stage => {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = stage.name;
      button.dataset.qcStop = stage.id; button.addEventListener('click', () => onSelect(stage.at)); labels.append(button);
      const dot = document.createElement('i'); dot.style.left = `${stage.at * 100}%`; ticks.append(dot);
      return button;
    });
    // The fallback conveyor is only needed when fixed titles would collide.
    belt?.destroy?.();
    belt = createStageBelt(beltElement, stages.map(stage => stage.name), { onSelect });
    input.disabled = stages.length < 2; layout(); draw(progress);
  }
  function draw(value) {
    progress = value; belt?.draw(value);
    const current = Math.min(stages.length - 1, Math.ceil(value * (stages.length - 1) - 1e-6));
    buttons.forEach((button, i) => button.classList.toggle('is-current', i === current));
    [...ticks.children].forEach((dot, i) => dot.classList.toggle('is-passed', stages[i].at <= value));
  }
  new ResizeObserver(layout).observe(track);
  return { setStages, draw };
}
