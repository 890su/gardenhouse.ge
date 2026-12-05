// Live scene synchronised to the film; created only after the race ends.
export async function createRaceModel({canvas, base, page, isOpen}) {

  const THREE = await import('three');
  const {GLTFLoader} = await import('./vendor/three/loaders/GLTFLoader.js');
  const {OrbitControls} = await import('./vendor/three/controls/OrbitControls.js');
  const [gltf, data] = await Promise.all([
    new GLTFLoader().loadAsync(base + 'naina.glb'),
    fetch(base + 'naina-frames.json').then(r => {if(!r.ok)throw Error('Frame data unavailable');return r.json();}),
  ]);
  const F = data.frames, LAST = F.length;
  const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
  const conv = (x, y, z) => new THREE.Vector3(x, z, -y);          // Blender Z-up -> three Y-up

  const renderer = new THREE.WebGLRenderer({canvas, antialias: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const sky = document.createElement('canvas');
  sky.width = 4; sky.height = 256;
  const g = sky.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#6f97cf'); grad.addColorStop(0.55, '#c9d6e2'); grad.addColorStop(1, '#e8ebe6');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const skyTex = new THREE.CanvasTexture(sky);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;

  const hemi = new THREE.HemisphereLight(0xc6d6ee, 0x3b4a2c, 1.0);
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 70});
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun, sun.target);

  // Materials by Blender name; pine gets procedural growth rings in object space.
  const std = (c, rough, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({color: c, roughness: rough, metalness: metal, ...extra});
  const grain = (m) => {
    m.onBeforeCompile = sh => {
      sh.uniforms.uJit = {value: 0};
      m.userData.shader = sh;
      sh.vertexShader = 'varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
      sh.fragmentShader = 'varying vec3 vObj;\nuniform float uJit;\n' + sh.fragmentShader.replace('#include <color_fragment>',
        `#include <color_fragment>
        float r = length(vObj.yz) * 60.0 + sin(vObj.x * 2.3 + vObj.y * 9.0) * 1.6 + sin(vObj.x * 0.7) * 2.0;
        float band = smoothstep(0.15, 0.85, abs(fract(r) * 2.0 - 1.0));
        diffuseColor.rgb *= mix(0.88, 1.04, band) * (1.0 + uJit);`);
    };
    return m;
  };
  const MAT = {
    Pine: grain(std(lin(0.66, 0.34, 0.10), 0.62)),
    Pine_treated: grain(std(lin(0.30, 0.20, 0.10), 0.75)),
    Concrete: std(lin(0.42, 0.42, 0.40), 0.9),
    Roof_sheet: std(lin(0.028, 0.03, 0.033), 0.45, 0.55),
    Glass: std(lin(0.015, 0.025, 0.03), 0.06, 0.2),
    Steel_black: std(lin(0.02, 0.02, 0.02), 0.4, 0.7),
    Grass: std(lin(0.11, 0.19, 0.055), 0.95),
    Gravel: std(lin(0.20, 0.16, 0.12), 0.95),
    Strap: std(lin(0.75, 0.18, 0.08), 0.5),
    Leaves: std(lin(0.06, 0.13, 0.05), 0.9, 0, {flatShading: true}),
    Bark: std(lin(0.12, 0.08, 0.05), 0.9),
  };

  const parts = [], packs = [];
  gltf.scene.traverse(o => {
    if (o.isMesh) {
      o.material = MAT[o.material.name] || o.material;
      o.castShadow = !/^(Ground|Gravel_pad)/.test(o.name);
      o.receiveShadow = true;
      const jit = (Math.sin(o.id * 12.9898) * 43758.5453 % 1) * 0.12;
      o.onBeforeRender = (r, s, c, geo, mat) => { if (mat.userData.shader) mat.userData.shader.uniforms.uJit.value = jit; };
    }
    const x = o.userData;
    if (x && x.start != null) parts.push({o, s: x.start, e: x.end, spin: x.spin, fly: conv(...x.fly), p: o.position.clone(), q: o.quaternion.clone()});
    if (x && x.shrink) packs.push({o, a: x.shrink[0], b: x.shrink[1]});
  });
  scene.add(gltf.scene);

  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 400);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {enablePan: false, enableDamping: true, dampingFactor: 0.08, minDistance: 5, maxDistance: 32,
    minPolarAngle: 0.12, maxPolarAngle: Math.PI / 2 - 0.05});            // never below the ground
  const centre = new THREE.Vector3(0, 1.2, 0);
  const Y = new THREE.Vector3(0, 1, 0);
  let shift = 0, active = false, raf = 0;

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    project();
  };
  const project = (lens) => {
    if (lens) camera.fov = 2 * Math.atan(Math.tan(Math.atan(18 / lens)) / camera.aspect) * 180 / Math.PI;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] += 2 * shift * camera.aspect;   // Blender lens shift (fraction of width)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };
  new ResizeObserver(() => { size(); if (active) renderer.render(scene, camera); }).observe(canvas);

  const pose = (f) => {
    const r = F[Math.min(LAST, Math.max(1, f)) - 1];
    const pos = conv(r[0], r[1], r[2]), fwd = conv(r[3], r[4], r[5]).normalize();
    const t = pos.clone().addScaledVector(fwd, Math.max(2, centre.clone().sub(pos).dot(fwd)));
    return {pos, target: t, lens: r[9], shift: r[10], sun: conv(r[11], r[12], r[13]).normalize(), energy: r[14], rgb: [r[15], r[16], r[17]], sky: r[18]};
  };
  const applyFrame = (f) => {
    for (const P of parts) {
      P.o.visible = f >= P.s;
      if (!P.o.visible) continue;
      const u = Math.min(1, Math.max(0, (f - P.s) / (P.e - P.s))), k = 1 - (1 - (1 - u) ** 3);
      P.o.position.copy(P.p).addScaledVector(P.fly, k);
      P.o.quaternion.setFromAxisAngle(Y, P.spin * k).multiply(P.q);
    }
    for (const K of packs) {
      K.o.visible = f <= K.b;
      K.o.scale.y = f <= K.a ? 1 : 1 + (0.04 - 1) * Math.min(1, (f - K.a) / (K.b - K.a));
    }
    const L = pose(f);
    sun.position.copy(centre).addScaledVector(L.sun, -35);
    sun.target.position.copy(centre);
    sun.intensity = L.energy * 0.85;
    sun.color.setRGB(...L.rgb, THREE.LinearSRGBColorSpace);
    hemi.intensity = L.sky * 1.5;
    return L;
  };
  const setCam = (L) => {
    camera.position.copy(L.pos);
    camera.up.copy(Y);
    shift = L.shift;
    project(L.lens);
    controls.target.copy(L.target);
    camera.lookAt(L.target);
  };
  const loop = () => { if (!active || !isOpen() || document.hidden) { active=false; return; } controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
  let frameNow = 1;

  // Press: line the 3D scene up with the paused frame (still invisible). Show it only once the pointer moves,
  // so a tap stays a play/pause toggle on the film.
  let down = null;
  const prepare = () => {
    controls.enabled=true;
    const v = page.video;
    frameNow = Math.min(LAST, Math.max(1, Math.round(v.currentTime * page.FPS) + 1));
    size();
    setCam(applyFrame(frameNow));
    controls.update();
    renderer.render(scene, camera);
  };
  canvas.addEventListener('pointerdown', e => {
    if (!isOpen() || page.getState() !== 'done' || !e.isPrimary) return;
    down = {x: e.clientX, y: e.clientY};
    if (!active) prepare();
  }, true);
  canvas.addEventListener('pointermove', e => {
    if (!down || active || Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) return;
    page.stopAnim();
    canvas.classList.add('on');
    
    active = true; raf = requestAnimationFrame(loop);
  }, true);
  window.addEventListener('pointerup', () => { down = null; });
  canvas.addEventListener('pointercancel', () => { down = null; });

  let backToken = 0;
  const api = {
    get active() { return active; },
    hide() { backToken++; active = false; down = null; cancelAnimationFrame(raf); controls.enabled=false; canvas.classList.remove('on'); },
    back() {   // glide back to the film's own camera, then hand over to the film
      return new Promise(res => {
        const token = ++backToken;
        const L = pose(frameNow), p0 = camera.position.clone(), t0 = controls.target.clone(), start = performance.now();
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, dur = calm ? 0 : 450;
        const step = () => {
          if (token !== backToken || !isOpen()) {res();return;}
          const u = dur ? Math.min(1, (performance.now() - start) / dur) : 1, e = u * u * (3 - 2 * u);
          camera.position.lerpVectors(p0, L.pos, e);
          controls.target.lerpVectors(t0, L.target, e);
          camera.lookAt(controls.target);
          renderer.render(scene, camera);
          if (u < 1) requestAnimationFrame(step);
          else { setCam(L); renderer.render(scene, camera); api.hide(); res(); }
        };
        active = false; cancelAnimationFrame(raf); step();
      });
    },
  };
  return api;
}
