import { createConstructionPlan, constructionState, constructionChanges, constructionFrames } from './construction-plan.mjs';
import { loadConstructionScene } from './construction-scene.mjs?v=site5';
import { createConstructionWorld } from './construction-look.mjs';

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const ease = (n) => n * n * (3 - 2 * n);

export function createAssemblyPlayer(photo, callbacks, cameraProfile = {}) {
  const canvas = photo.querySelector('[data-orbit-canvas]');
  const backdrop = photo.querySelector('[data-site-backdrop]');
  // An old rendered sequence cannot represent the selected services or quiz mesh.
  // Keep the catalogue photo and the working quote form if WebGL is unavailable.
  const unavailable = () => {
    canvas.hidden = true; photo.classList.remove('has-orbit', 'is-building', 'is-preparing');
    photo.querySelector('[data-assembly-canvas]').hidden = true;
    playback('idle'); callbacks.onError?.();
  };
  const fallback = { configure() {}, stop() {}, pause() {}, play: unavailable, seek: unavailable, cutaway: unavailable, resume: unavailable };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let THREE, renderer, scene, camera, controls, loader;
  let initialization, pending, root, construction, base, version = 0, token = 0, abort;
  let modelInfo = {}, selection = {}, plan = createConstructionPlan(selection);
  let failed = false, drawFrame = 0, motionFrame = 0, radius = 14, finishTween;
  let currentProgress = 1, resumePhase = 'build', cameraRemaining = 850, backgroundMix = 0;
  let transitionState, transitionTarget;
  let isPlaying = false, fallbackMode = false, gesture, tapTimer;
  let cameraRevision = 0, lastCameraInput = -Infinity;
  const target = { x: 0, y: 1.25, z: 0 };
  const eyeHeight = cameraProfile.height ?? 2.4;
  const homeAngle = { theta: cameraProfile.azimuth ?? .61, phi: 1.53 };

  function playback(state) {
    isPlaying = state === 'playing' || state === 'loading';
    photo.dataset.playback = state; callbacks.onPlayback?.(state);
  }

  function invalidate() {
    if (drawFrame || !renderer || document.hidden || !photo.isConnected || photo.hidden) return;
    drawFrame = requestAnimationFrame(() => { drawFrame = 0; resize(); renderer.render(scene, camera); });
  }
  function resize() {
    const width = photo.clientWidth, height = photo.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.75);
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
      camera.aspect = width / height; camera.updateProjectionMatrix();
    }
  }
  // Photo plate of the empty plot fades in behind the finished house: the 3D sky, ground and trees
  // fade out over it. Any camera input sets the value back to 0 (plain 3D site).
  let skyDome = null, siteMaterials = null, shadowCatcher = null;
  function siteMix(value = 0) {
    backgroundMix = value; backdrop.style.opacity = String(value);
    if (scene && THREE) {
      if (value > 0 && !skyDome && scene.background?.isTexture) {
        skyDome = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.MeshBasicMaterial({ map: scene.background, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }));
        skyDome.renderOrder = -1; skyDome.frustumCulled = false; scene.add(skyDome); scene.background = null;
      }
      if (skyDome) { skyDome.position.copy(camera.position); skyDome.material.opacity = 1 - value; skyDome.visible = value < .999; }
      if (root && !siteMaterials) {
        siteMaterials = [];
        root.traverse((object) => {
          let node = object, site = false;
          while (node && node !== root) { if (/^(Ground|Gravel_pad|Tree)/.test(node.name)) { site = true; break; } node = node.parent; }
          if (!site || !object.isMesh) return;
          object.material = [].concat(object.material).map((m) => { const c = m.clone(); c.transparent = true; siteMaterials.push(c); return c; });
          if (object.material.length === 1) object.material = object.material[0];
        });
      }
      for (const m of siteMaterials || []) { m.opacity = 1 - value; m.depthWrite = value < .5; }
      // The house keeps its shadow on the photo: a shadow-only plane at ground level.
      if (value > 0 && root && !shadowCatcher) {
        let groundY = 0; const box = new THREE.Box3();
        root.traverse((object) => { if (object.isMesh && /^(Ground|Gravel_pad)/.test(object.name)) { box.setFromObject(object); groundY = Math.max(groundY, box.max.y); } });
        shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0, transparent: true, depthWrite: false }));
        shadowCatcher.rotation.x = -Math.PI / 2; shadowCatcher.position.y = groundY + .004; shadowCatcher.receiveShadow = true; shadowCatcher.renderOrder = 1;
        scene.add(shadowCatcher);
      }
      if (shadowCatcher) { shadowCatcher.material.opacity = .7 * value; shadowCatcher.visible = value > 0; }
    }
    photo.dataset.view = value > .99 ? 'site' : 'studio'; invalidate();
  }
  function pose(theta, phi, distance = radius) {
    const spherical = new THREE.Spherical(distance, clamp(phi, .28, Math.PI / 2 - .025), theta);
    camera.position.setFromSpherical(spherical).add(controls.target); controls.update(); invalidate();
  }
  function audit() {
    if (!camera) return;
    // Useful diagnostics for QA, including the hard above-ground constraint.
    photo.dataset.cameraHeight = camera.position.y.toFixed(3);
    photo.dataset.cameraPolar = controls.getPolarAngle().toFixed(4);
    photo.dataset.cameraAzimuth = controls.getAzimuthalAngle().toFixed(4);
  }
  function disposeRoot(object) {
    if (!object) return;
    const materials = new Set(), textures = new Set();
    object.traverse((child) => {
      child.geometry?.dispose();
      for (const material of child.material ? [].concat(child.material) : []) materials.add(material);
    });
    for (const material of materials) {
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      material.dispose();
    }
    for (const texture of textures) { texture.source?.data?.close?.(); texture.dispose(); }
    object.removeFromParent();
  }
  function interrupt() {
    clearTimeout(tapTimer); tapTimer = null;
    token += 1; cancelAnimationFrame(motionFrame); motionFrame = 0;
    finishTween?.(false); finishTween = null;
    if (controls) controls.enabled = true;
    photo.classList.remove('is-building', 'is-preparing');
  }
  function interactive() {
    cameraRevision += 1; lastCameraInput = performance.now();
    siteMix(0);
    if (!isPlaying) photo.dataset.motion = 'orbiting';
    if (currentProgress >= 1) { resumePhase = 'camera'; cameraRemaining = 850; }
  }
  function cameraBusy() { return !!gesture || performance.now() - lastCameraInput < 650; }
  function orbit(deltaSeconds) {
    if (reduced.matches || cameraBusy()) return;
    // Let OrbitControls keep its polar/distance limits and yield to native input.
    controls.autoRotate = true;
    controls.update(Math.min(deltaSeconds, .1));
    controls.autoRotate = false;
  }
  async function initialize() {
    if (initialization) return initialization;
    initialization = (async () => {
      const modules = await Promise.all([
        import('./vendor/three/three.module.js'),
        import('./vendor/three/controls/OrbitControls.js'),
        import('./vendor/three/loaders/GLTFLoader.js'),
      ]);
      THREE = modules[0];
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
      renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(cameraProfile.fov ?? 30, 4 / 3, .1, 150);
      controls = new modules[1].OrbitControls(camera, canvas);
      controls.target.set(target.x, target.y, target.z);
      controls.enablePan = false; controls.enableDamping = false;
      controls.autoRotateSpeed = .9;
      controls.minPolarAngle = .28; controls.maxPolarAngle = Math.PI / 2 - .025;
      controls.minDistance = 8; controls.maxDistance = 26; controls.rotateSpeed = .65; controls.zoomSpeed = .75;
      controls.addEventListener('change', () => { audit(); invalidate(); });
      controls.addEventListener('start', () => { if (!gesture || gesture.moved || gesture.multiple) interactive(); });
      controls.addEventListener('end', () => { lastCameraInput = performance.now(); if (!isPlaying && photo.dataset.motion === 'orbiting') photo.dataset.motion = 'paused'; audit(); });
      createConstructionWorld(THREE, scene, renderer);
      loader = new modules[2].GLTFLoader();
      new ResizeObserver(invalidate).observe(photo);
      canvas.addEventListener('keydown', (event) => {
        if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); toggle(); return; }
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', '+', '-', '='].includes(event.key)) return;
        event.preventDefault();
        if (event.key === 'Home') { home(); return; }
        interactive();
        const theta = controls.getAzimuthalAngle() + (event.key === 'ArrowLeft' ? -.16 : event.key === 'ArrowRight' ? .16 : 0);
        const phi = controls.getPolarAngle() + (event.key === 'ArrowUp' ? -.10 : event.key === 'ArrowDown' ? .10 : 0);
        const distance = clamp(camera.position.distanceTo(controls.target) * (event.key === '-' ? 1.08 : ['+', '='].includes(event.key) ? .92 : 1), controls.minDistance, controls.maxDistance);
        pose(theta, phi, distance);
      });
      canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault(); interrupt(); canvas.hidden = true; photo.classList.remove('has-orbit'); siteMix(0); failed = true;
        fallbackMode = true; callbacks.onMode?.('fallback'); fallback.play();
      });
      pose(homeAngle.theta, homeAngle.phi); callbacks.onMode?.('webgl');
    })();
    return initialization;
  }
  async function ready() {
    if (failed) return false;
    const currentVersion = version;
    try { await initialize(); } catch { failed = true; canvas.hidden = true; callbacks.onMode?.('fallback'); return false; }
    if (currentVersion !== version) return false;
    if (root) { canvas.hidden = false; photo.classList.add('has-orbit'); invalidate(); return true; }
    if (!pending) {
      const source = base;
      const signal = abort.signal;
      pending = loadConstructionScene({ THREE, loader, base: source, model: modelInfo, detailed: modelInfo.id === 'naina' && modelInfo.detailed !== false, signal }).then((loaded) => {
        if (currentVersion !== version) { disposeRoot(loaded.root); return false; }
        construction = loaded; root = loaded.root;
        scene.add(root);
        photo.dataset.sceneSource = construction.detailed ? 'quiz-geometry' : 'catalogue-parts';
        photo.dataset.environment = 'quiz-site'; photo.dataset.totalParts = loaded.parts; photo.dataset.people = 0;
        const box = loaded.bounds;
        const bounds = box.getSize(new THREE.Vector3());
        photo.dataset.modelBounds = [bounds.x, bounds.y, bounds.z].map((n) => n.toFixed(3)).join(',');
        resize();
        const width = Math.abs(bounds.x * Math.cos(homeAngle.theta)) + Math.abs(bounds.z * Math.sin(homeAngle.theta));
        radius = width / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * .82);
        homeAngle.phi = Math.acos(clamp((eyeHeight - target.y) / radius, -1, 1));
        // Fit all eight world-space corners without changing the selected eye height.
        for (let attempt = 0; attempt < 12; attempt += 1) {
          pose(homeAngle.theta, homeAngle.phi); camera.updateMatrixWorld();
          let edge = 0;
          for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
            const point = new THREE.Vector3(x, y, z).project(camera); edge = Math.max(edge, Math.abs(point.x), Math.abs(point.y));
          }
          if (edge < .88) break;
          radius *= 1.035; homeAngle.phi = Math.acos((eyeHeight - target.y) / radius);
        }
        controls.minDistance = Math.max(bounds.x, bounds.z) * 1.5; controls.maxDistance = radius * 1.8;
        pose(homeAngle.theta, homeAngle.phi); setProgress(currentProgress, false); canvas.hidden = false; photo.classList.add('has-orbit'); invalidate(); return true;
      }).catch((error) => { if (currentVersion === version) pending = null; throw error; });
    }
    return pending;
  }
  function setProgress(value, notify = true) {
    if (!root) return;
    const progress = plan.stages.length === 1 ? 0 : clamp(value, 0, 1);
    currentProgress = progress;
    construction.apply(progress, selection, plan);
    photo.dataset.visibleParts = root.userData.visibleParts;
    photo.dataset.treatment = root.userData.treatment;
    syncVisualState();
    if (notify) callbacks.onFrame?.(progress, plan.current(progress));
    invalidate();
  }
  function tween(duration, update, activeToken) {
    return new Promise((resolve) => {
      finishTween = resolve;
      let start;
      function tick() {
        if (activeToken !== token || document.hidden) { resolve(false); return; }
        const now = performance.now(); start ??= now; const elapsed = now - start;
        const u = reduced.matches || duration <= 0 ? 1 : Math.min(1, elapsed / duration);
        update(u); invalidate();
        if (u < 1) motionFrame = requestAnimationFrame(tick); else { motionFrame = 0; finishTween = null; resolve(true); }
      }
      motionFrame = requestAnimationFrame(tick);
    });
  }
  async function arrive(activeToken) {
    // Camera input never cancels construction. Finish the camera return only
    // after the visitor releases it; restart from their new pose, without jumps.
    while (activeToken === token) {
      if (cameraBusy()) {
        if (!await tween(100, () => {}, activeToken)) return;
        continue;
      }
      const revision = cameraRevision;
      if (resumePhase !== 'backdrop') {
        resumePhase = 'camera';
        const theta = controls.getAzimuthalAngle(), phi = controls.getPolarAngle(), distance = camera.position.distanceTo(controls.target);
        const delta = Math.atan2(Math.sin(homeAngle.theta - theta), Math.cos(homeAngle.theta - theta));
        const duration = Math.max(1, cameraRemaining);
        if (!await tween(duration, (u) => {
          if (revision !== cameraRevision || cameraBusy()) return;
          cameraRemaining = duration * (1 - u);
          pose(theta + delta * ease(u), phi + (homeAngle.phi - phi) * ease(u), distance + (radius - distance) * ease(u));
        }, activeToken)) return;
        if (revision !== cameraRevision || cameraBusy()) { cameraRemaining = 850; continue; }
        resumePhase = 'backdrop';
      }
      const from = backgroundMix;
      if (!await tween(700 * (1 - from), (u) => {
        if (revision === cameraRevision && !cameraBusy()) siteMix(from + (1 - from) * ease(u));
      }, activeToken)) return;
      if (revision !== cameraRevision || cameraBusy()) { resumePhase = 'camera'; cameraRemaining = 850; continue; }
      resumePhase = 'ended'; photo.dataset.motion = 'complete'; playback('ended'); callbacks.onComplete(); return;
    }
  }
  function configure(modelId, sourceBase, backgroundUrl, info = {}, options = {}) {
    interrupt(); fallback.configure(modelId, sourceBase); abort?.abort(); abort = new AbortController();
    version += 1; pending = null; disposeRoot(root); root = null; construction = null;
    transitionState = transitionTarget = null;
    modelInfo = { ...info, id: modelId }; selection = { ...options }; plan = createConstructionPlan(selection);
    currentProgress = 1; resumePhase = 'build'; cameraRemaining = 850; gesture = null; fallbackMode = false;
    cameraRevision += 1; lastCameraInput = -Infinity;
    siteMaterials = null; if (shadowCatcher) { scene?.remove(shadowCatcher); shadowCatcher.geometry.dispose(); shadowCatcher.material.dispose(); shadowCatcher = null; } base = sourceBase; canvas.hidden = true; photo.classList.remove('has-orbit'); backdrop.style.backgroundImage = `url(${JSON.stringify(backgroundUrl)})`;
    siteMix(0); photo.dataset.assemblyModel = modelId; photo.dataset.motion = 'idle';
    playback('idle');
  }
  function setSelection(options, { animate = false } = {}) {
    const from = transitionState ? { ...transitionState } : construction?.getState() || constructionState(selection, plan, currentProgress);
    selection = { ...options }; plan = createConstructionPlan(selection);
    if (!animate) return;
    interrupt(); transitionState = from; transitionTarget = constructionState(selection, plan, 1);
    resumePhase = 'transition'; cameraRemaining = 850; playback(root ? 'playing' : 'loading');
    return run(async (object, activeToken) => {
      if (!object) return fallback.play();
      construction.applyState(transitionState); await continueTransition(activeToken);
    });
  }
  function syncVisualState() {
    photo.dataset.visibleParts = root.userData.visibleParts;
    photo.dataset.treatment = root.userData.treatment;
    for (const [key, value] of Object.entries(root.userData.constructionState || {})) photo.dataset[key] = value.toFixed(4);
    invalidate();
  }
  async function continueTransition(activeToken) {
    playback('playing'); siteMix(0);
    photo.dataset.motion = 'playing'; photo.classList.add('is-building');
    const targetState = transitionTarget;
    for (const key of constructionChanges(transitionState, targetState)) {
      const from = transitionState[key], to = targetState[key];
      photo.dataset.transitionPart = key; photo.dataset.transitionDirection = to > from ? 'forward' : 'reverse';
      const phase = ['structure', 'cover'].includes(key) ? 'roof' : key;
      const index = plan.stages.findIndex(stage => stage.id === phase);
      let cameraTime = performance.now();
      if (!await tween(Math.abs(to - from) * constructionFrames[key] / 90 * 1000, u => {
        transitionState[key] = from + (to - from) * u;
        construction.applyState(transitionState); syncVisualState();
        const now = performance.now(); orbit((now - cameraTime) / 1000); cameraTime = now;
        if (index > 0) {
          const amount = key === 'structure' && selection.roof ? transitionState[key] * .65 : key === 'cover' ? .65 + transitionState[key] * .35 : transitionState[key];
          currentProgress = (index - 1 + amount) / (plan.stages.length - 1);
          callbacks.onFrame?.(currentProgress, phase);
        }
      }, activeToken)) return;
    }
    transitionTarget = transitionState = null;
    photo.dataset.transitionPart = ''; photo.dataset.transitionDirection = '';
    setProgress(1); resumePhase = 'camera'; photo.classList.remove('is-building'); await arrive(activeToken);
  }
  function stop(preserveFrame = false) {
    interrupt(); fallback.stop(preserveFrame);
    if (!preserveFrame) { transitionState = transitionTarget = null; if (root) setProgress(1, false); }
    photo.dataset.motion = 'idle';
    playback(preserveFrame ? 'paused' : 'idle');
  }
  async function run(action) {
    const activeToken = token; const currentVersion = version;
    try {
      const loaded = await ready();
      if (activeToken !== token || currentVersion !== version) return;
      if (!loaded) { fallbackMode = true; callbacks.onMode?.('fallback'); return action(null, activeToken); }
      fallbackMode = false;
      return action(root, activeToken);
    } catch { if (activeToken === token && currentVersion === version) { photo.classList.remove('is-preparing'); callbacks.onError?.(); } }
  }
  function play(mode = 'all') {
    interrupt(); transitionState = transitionTarget = null; siteMix(0); photo.classList.add('is-preparing'); photo.dataset.motion = 'loading';
    const stage = plan.stages.findIndex(item => item.id === mode);
    currentProgress = stage > 0 ? plan.stages[stage - 1].at : 0; resumePhase = 'build'; cameraRemaining = 850;
    playback('loading');
    return run(async (object, activeToken) => {
      if (!object) { photo.classList.remove('is-preparing'); return fallback.play(mode); }
      photo.classList.remove('is-preparing'); photo.classList.add('is-building'); photo.dataset.motion = 'playing';
      playback('playing');
      controls.enabled = true;
      if (!reduced.matches) pose(-.4, .94);
      await continuePlayback(activeToken);
    });
  }
  function seek(value) {
    interrupt(); transitionState = transitionTarget = null; siteMix(0);
    currentProgress = clamp(value, 0, 1); resumePhase = currentProgress < 1 ? 'build' : 'camera'; cameraRemaining = 850;
    playback('paused');
    return run((object) => { if (!object) return fallback.seek(value); setProgress(value); photo.dataset.motion = 'paused'; });
  }
  function snap(value) {
    interrupt(); siteMix(0);
    const from = clamp(value, 0, 1), to = plan.nearest(from);
    resumePhase = to < 1 ? 'build' : 'camera'; cameraRemaining = 850; playback('paused');
    return run(async (object, activeToken) => {
      if (!object) return fallback.seek(to);
      photo.dataset.motion = 'snapping';
      if (await tween(280, (u) => setProgress(from + (to - from) * ease(u)), activeToken)) {
        setProgress(to); photo.dataset.motion = 'paused';
      }
    });
  }
  function jump(value) { return seek(plan.nearest(value)); }
  function cutaway() {
    interrupt(); siteMix(0);
    return run((object) => {
      if (!object) return fallback.cutaway();
      setProgress(1, false); construction.apply(1, selection, plan, true);
      const roof = plan.stages.findIndex(stage => stage.id === 'roof');
      currentProgress = roof > 0 ? plan.stages[roof - 1].at : 1; resumePhase = 'build'; cameraRemaining = 850; playback('paused');
      callbacks.onFrame?.(1, 'cutaway'); photo.dataset.motion = 'cutaway'; invalidate();
    });
  }
  // Finished house on the plot, no motion: shown after a model is chosen and before the first calculation.
  function still() {
    interrupt(); transitionState = transitionTarget = null; resumePhase = 'ended'; cameraRemaining = 850;
    playback('loading');
    return run((object) => {
      if (!object) { playback('ended'); return fallback.seek(1); }
      setProgress(1); pose(homeAngle.theta, homeAngle.phi, radius); siteMix(1);
      photo.dataset.motion = 'complete'; playback('ended'); invalidate();
    });
  }
  function home() {
    interrupt(); siteMix(0);
    resumePhase = 'camera'; cameraRemaining = 850; playback('playing');
    return run(async (object, activeToken) => {
      if (!object) return fallback.seek(1);
      setProgress(1); await arrive(activeToken);
    });
  }
  async function continuePlayback(activeToken) {
    if (resumePhase === 'build') {
      const from = plan.timeAt(currentProgress); setProgress(currentProgress);
      let cameraTime = performance.now();
      if (!await tween(plan.duration - from, (u) => {
        const now = performance.now(); orbit((now - cameraTime) / 1000); cameraTime = now;
        setProgress(plan.progressAt(from + (plan.duration - from) * u));
      }, activeToken)) return;
      resumePhase = 'camera'; cameraRemaining = 850;
    }
    photo.classList.remove('is-building'); await arrive(activeToken);
  }
  function pause() {
    interrupt(); if (fallbackMode) fallback.pause();
    photo.dataset.motion = 'paused'; playback('paused');
  }
  function resume() {
    interrupt(); playback('playing');
    return run(async (object, activeToken) => {
      if (!object) return fallback.resume();
      photo.dataset.motion = 'playing';
      if (transitionTarget) return continueTransition(activeToken);
      if (resumePhase === 'build') photo.classList.add('is-building');
      await continuePlayback(activeToken);
    });
  }
  function toggle() {
    if (isPlaying) pause();
    else if (['idle', 'ended'].includes(photo.dataset.playback)) play();
    else resume();
  }
  // Capture before OrbitControls: a stationary tap toggles playback; a drag or
  // multi-touch gesture belongs to the camera. Release completes before toggle.
  photo.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (gesture) { gesture.multiple = true; interactive(); return; }
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, multiple: !event.isPrimary };
  }, true);
  photo.addEventListener('pointermove', (event) => {
    if (!gesture || gesture.id !== event.pointerId) return;
    if (!gesture.moved && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 8) {
      gesture.moved = true; interactive();
    }
  }, true);
  photo.addEventListener('pointerup', (event) => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const tap = !gesture.moved && !gesture.multiple && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) <= 8;
    if (!tap) lastCameraInput = performance.now();
    gesture = null;
    if (tap) {
      clearTimeout(tapTimer); const tappedVersion = version;
      tapTimer = setTimeout(() => {
        tapTimer = null;
        if (version === tappedVersion && !document.hidden && photo.isConnected && !photo.hidden) toggle();
      }, 0);
    }
  }, true);
  photo.addEventListener('pointercancel', () => { gesture = null; }, true);
  window.addEventListener('pointerup', (event) => { if (!photo.contains(event.target)) gesture = null; }, true);
  reduced.addEventListener('change', () => { if (reduced.matches && isPlaying) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (isPlaying) pause(); } else invalidate(); });
  return { configure, setSelection, stop, play, seek, snap, jump, cutaway, home, toggle, pause, resume, still };
}
