// Prototype conveyor: slow drift through a stage, faster travel at the boundary.
export function createStageBelt(element, names, { onSelect } = {}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const items = names.map((name, index) => {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = name;
    button.tabIndex = -1; button.dataset.stage = index;
    button.addEventListener('click', () => onSelect?.(names.length > 1 ? index / (names.length - 1) : 0));
    element.append(button); return button;
  });
  let position = 1;
  let endLabel;
  // Align the centre of each title with the calculator's actual snap boundary.
  const drift = (fraction) => fraction - .85 * Math.sin(2 * Math.PI * fraction) / (2 * Math.PI);
  function draw(value = position, finalText = endLabel) {
    position = Math.max(0, Math.min(1, value));
    endLabel = position === 1 ? finalText : undefined;
    const last = items.length - 1, raw = position * last, k = Math.floor(raw);
    const cursor = position === 0 ? 0 : position === 1 ? last : k + drift(raw - k);
    const gap = Math.min(190, element.clientWidth * .5);
    items[last].textContent = finalText || names[last];
    items.forEach((item, index) => {
      const distance = index - cursor;
      const active = reduced.matches ? index === Math.min(last, Math.ceil(raw)) : Math.abs(distance) < .5 || position === 0 && index === 0;
      const visible = reduced.matches ? active : Math.abs(distance) < 1.7;
      item.style.visibility = visible ? 'visible' : 'hidden';
      item.style.transform = reduced.matches ? 'translateX(-50%)' : `translateX(calc(-50% + ${(distance * gap).toFixed(2)}px))`;
      item.style.opacity = visible ? reduced.matches ? '1' : String(Math.max(0, 1 - Math.abs(distance) / 1.45)) : '0';
      item.classList.toggle('is-current', active);
    });
  }
  const observer = new ResizeObserver(() => draw()); observer.observe(element);
  const onReduced = () => draw(); reduced.addEventListener('change', onReduced);
  return { draw, destroy() { observer.disconnect(); reduced.removeEventListener('change', onReduced); } };
}
