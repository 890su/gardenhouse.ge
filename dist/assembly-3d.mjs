// Fixed-camera frames rendered from measured Blender geometry.
// Compressed frames are prefetched; at most eight decoded images stay in memory.
export function createAssemblyPlayer(photo, { onStage, onFrame, onComplete, onError, onPlayback }) {
  const canvas = photo.querySelector('[data-assembly-canvas]');
  const context = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let base, generation = 0, manifestPromise, controller;
  let currentIndex = -1, playing = false, playbackMode = 'all';
  const blobs = new Map(), decoded = new Map();
  const phase = (part) => part.startsWith('Roof') ? 2 : part.startsWith('Wall') || part === 'Joinery' || part === 'Floor' ? 1 : 0;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function stop(preserveFrame = false) {
    playing = false;
    generation += 1; if (!preserveFrame) canvas.hidden = true;
    photo.classList.remove('is-building', 'is-preparing'); photo.dataset.motion = 'idle';
  }
  function configure(modelId, sourceBase) {
    stop(); controller?.abort(); controller = new AbortController();
    base = sourceBase; manifestPromise = null; blobs.clear();
    currentIndex = -1; playbackMode = 'all';
    for (const image of decoded.values()) image.then((bitmap) => bitmap.close()).catch(() => {});
    decoded.clear(); photo.dataset.assemblyModel = modelId;
  }
  function manifest() {
    if (!manifestPromise) {
      manifestPromise = fetch(`${base}/manifest.json`, { signal: controller.signal }).then((response) => {
        if (!response.ok) throw new Error('Assembly manifest unavailable'); return response.json();
      }).catch((error) => { manifestPromise = null; throw error; });
    }
    return manifestPromise;
  }
  function blob(file) {
    if (!blobs.has(file)) {
      blobs.set(file, fetch(`${base}/${file}`, { signal: controller.signal }).then((response) => {
        if (!response.ok) throw new Error('Assembly frame unavailable'); return response.blob();
      }).catch((error) => { blobs.delete(file); throw error; }));
    }
    return blobs.get(file);
  }
  function bitmap(file) {
    if (!decoded.has(file)) {
      const promise = blob(file).then((value) => createImageBitmap(value)); decoded.set(file, promise);
      while (decoded.size > 8) {
        const oldest = decoded.keys().next().value;
        decoded.get(oldest).then((image) => image.close()).catch(() => {}); decoded.delete(oldest);
      }
      promise.catch(() => { if (decoded.get(file) === promise) decoded.delete(file); });
    }
    return decoded.get(file);
  }
  function draw(image) {
    if (canvas.width !== image.width || canvas.height !== image.height) { canvas.width = image.width; canvas.height = image.height; }
    context.drawImage(image, 0, 0); canvas.hidden = false;
  }
  async function showFrame(data, index, token) {
    const record = data.frames[index]; const image = await bitmap(record.file);
    if (token !== generation) return false;
    currentIndex = index;
    draw(image); onStage(index === data.frames.length - 1 ? 4 : phase(record.part));
    onFrame?.(index / (data.frames.length - 1), index === data.frames.length - 1 ? 'complete' : record.part); return true;
  }
  async function seek(progress) {
    stop(true); const token = generation;
    playbackMode = 'all';
    try {
      const data = await manifest();
      const index = Math.round(Math.max(0, Math.min(1, progress)) * (data.frames.length - 1));
      if (token !== generation) return;
      await showFrame(data, index, token); if (token === generation) photo.dataset.motion = 'paused';
      if (token === generation) onPlayback?.('paused');
    } catch { if (token === generation) onError?.(); }
  }
  async function cutaway() {
    stop(); const token = generation;
    try {
      const data = await manifest(); const image = await bitmap(data.cutaway);
      if (token !== generation) return;
      currentIndex = Math.max(0, data.frames.findIndex((frame) => frame.part.startsWith('Roof')) - 1);
      playbackMode = 'roof';
      draw(image); photo.dataset.motion = 'cutaway'; onStage(4); onFrame?.(1, 'cutaway'); onPlayback?.('paused');
    } catch { if (token === generation) onError?.(); }
  }
  async function play(mode = 'all', fromCurrent = false) {
    stop(fromCurrent); const token = generation; playing = true; onPlayback?.('loading');
    if (!fromCurrent) { currentIndex = -1; playbackMode = mode; }
    photo.classList.add('is-preparing'); photo.dataset.motion = 'loading';
    try {
      const data = await manifest(); if (token !== generation) return;
      if (reduced.matches) {
        canvas.hidden = true; currentIndex = data.frames.length - 1; playing = false;
        photo.classList.remove('is-preparing'); photo.dataset.motion = 'complete';
        onStage(4); onFrame?.(1, 'complete'); onPlayback?.('ended'); onComplete(); return;
      }
      const frames = data.frames.filter((frame, index) => index > currentIndex && (playbackMode !== 'roof' || frame.part.startsWith('Roof')));
      let next = 0;
      await Promise.all(Array.from({ length: 4 }, async () => {
        while (next < frames.length && token === generation) await blob(frames[next++].file);
      }));
      if (token !== generation) return;
      photo.classList.remove('is-preparing'); photo.classList.add('is-building'); photo.dataset.motion = 'playing'; onPlayback?.('playing');
      for (let index = 0; index < frames.length; index += 1) {
        if (token !== generation) return;
        const record = frames[index]; const started = performance.now();
        if (!await showFrame(data, data.frames.indexOf(record), token)) return;
        for (const ahead of frames.slice(index + 1, index + 3)) bitmap(ahead.file).catch(() => {});
        await wait(Math.max(0, (record.progress === 1 ? 200 : 1000 / data.fps) - (performance.now() - started)));
      }
      if (token !== generation) return;
      photo.classList.remove('is-building'); photo.dataset.motion = 'complete';
      playing = false; onPlayback?.('ended');
      onStage(4); onFrame?.(1, 'complete'); onComplete();
    } catch { if (token === generation) { stop(); onError?.(); } }
  }
  function pause() { stop(true); photo.dataset.motion = 'paused'; onPlayback?.('paused'); }
  function resume() { return play('all', true); }
  reduced.addEventListener('change', () => { if (playing) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
  return { configure, play, stop, seek, cutaway, pause, resume };
}
