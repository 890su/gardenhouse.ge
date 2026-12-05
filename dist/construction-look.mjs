// Calculator copy of the quiz's real-time art direction. The quiz module stays unchanged.
export function createConstructionMaterials(THREE) {
  const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
  const std = (name, color, roughness, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ name, color, roughness, metalness, ...extra });
  const grain = (material, axis = 'X') => {
    material.onBeforeCompile = shader => {
      shader.uniforms.uJit = { value: 0 }; material.userData.shader = shader;
      const coordinates = axis === 'Y' ? 'position.yxz' : axis === 'Z' ? 'position.zyx' : 'position';
      shader.vertexShader = 'varying vec3 vObj;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvObj = ${coordinates};`);
      shader.fragmentShader = 'varying vec3 vObj;\nuniform float uJit;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float r = length(vObj.yz) * 60.0 + sin(vObj.x * 2.3 + vObj.y * 9.0) * 1.6 + sin(vObj.x * 0.7) * 2.0;
        float band = smoothstep(0.15, 0.85, abs(fract(r) * 2.0 - 1.0));
        diffuseColor.rgb *= mix(0.88, 1.04, band) * (1.0 + uJit);`);
    };
    material.customProgramCacheKey = () => `quiz-pine-${axis}`;
    return material;
  };
  const materials = {
    Pine: grain(std('Pine', lin(.66, .34, .10), .62)),
    Pine_treated: grain(std('Pine_treated', lin(.30, .20, .10), .75)),
    Concrete: std('Concrete', lin(.42, .42, .40), .9),
    Roof_sheet: std('Roof_sheet', lin(.028, .03, .033), .45, .55),
    Glass: std('Glass', lin(.015, .025, .03), .06, .2),
    Steel_black: std('Steel_black', lin(.02, .02, .02), .4, .7),
    Grass: std('Grass', lin(.11, .19, .055), .95),
    Gravel: std('Gravel', lin(.20, .16, .12), .95),
    Strap: std('Strap', lin(.75, .18, .08), .5),
    Leaves: std('Leaves', lin(.06, .13, .05), .9, 0, { flatShading: true }),
    Bark: std('Bark', lin(.12, .08, .05), .9),
  };
  for (const axis of ['X', 'Y', 'Z']) materials[`Pine_${axis}`] = grain(std(`Pine_${axis}`, lin(.66, .34, .10), .62), axis);
  function resolve(material) {
    const name = material.name.replace(/\.\d+$/, '');
    const alias = /Graphite/.test(name) ? 'Roof_sheet' : /Glazing/.test(name) ? 'Glass' : /Blackened/.test(name) ? 'Steel_black' : /Treated/.test(name) ? 'Pine_treated' : name;
    return materials[alias] || material;
  }
  function apply(root) {
    const replaced = new Set(), textures = new Set();
    root.traverse(object => {
      if (!object.isMesh) return;
      const original = [].concat(object.material);
      const mapped = original.map(material => {
        const replacement = resolve(material);
        if (replacement !== material) replaced.add(material);
        return replacement;
      });
      object.material = Array.isArray(object.material) ? mapped : mapped[0];
      object.castShadow = !/^(Ground|Gravel_pad)/.test(object.name);
      object.receiveShadow = true;
      const jit = (Math.sin(object.id * 12.9898) * 43758.5453 % 1) * .12;
      object.onBeforeRender = (r, s, c, geometry, material) => {
        if (material.userData.shader) material.userData.shader.uniforms.uJit.value = jit;
      };
    });
    for (const material of replaced) {
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      material.dispose();
    }
    for (const texture of textures) { texture.source?.data?.close?.(); texture.dispose(); }
  }
  return { apply };
}

export function createConstructionWorld(THREE, scene, renderer) {
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const sky = document.createElement('canvas'); sky.width = 4; sky.height = 256;
  const context = sky.getContext('2d'), gradient = context.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, '#6f97cf'); gradient.addColorStop(.55, '#c9d6e2'); gradient.addColorStop(1, '#e8ebe6');
  context.fillStyle = gradient; context.fillRect(0, 0, 4, 256);
  const texture = new THREE.CanvasTexture(sky); texture.colorSpace = THREE.SRGBColorSpace;
  scene.background = texture;
  // Original quiz frame 701: daylight suitable for inspecting natural wood.
  const centre = new THREE.Vector3(0, 1.2, 0);
  const hemi = new THREE.HemisphereLight(0xc6d6ee, 0x3b4a2c, 1.35);
  const sun = new THREE.DirectionalLight(new THREE.Color().setRGB(1, .95, .87, THREE.LinearSRGBColorSpace), 4.2 * .85);
  sun.position.copy(centre).addScaledVector(new THREE.Vector3(.4762, -.6517, -.5904).normalize(), -35);
  sun.target.position.copy(centre); sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 70 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  scene.add(hemi, sun, sun.target);
}
