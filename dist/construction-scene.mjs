const clamp = n => Math.max(0, Math.min(1, n));
let palletBytes;
const bytes = async (url, signal) => {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error(`Scene unavailable: ${response.status}`);
  return response.arrayBuffer();
};

export async function loadConstructionScene({ THREE, loader, base, model, detailed, signal }) {
  const root = new THREE.Group(); root.name = 'Calculator_construction';
  const building = (await loader.parseAsync(await bytes(detailed ? new URL('./assets/naina-race/naina.glb', import.meta.url) : `${base}/cabin.glb`, signal), '')).scene;
  root.add(building);
  const wood = new Set(), parts = [];
  const dark = new THREE.Color('#704b2d');
  const Y = new THREE.Vector3(0, 1, 0), conv = vector => new THREE.Vector3(vector[0], vector[2], -vector[1]);
  const houseBounds = new THREE.Box3();
  const natural = new THREE.Color().setRGB(.66, .34, .10, THREE.LinearSRGBColorSpace);
  building.traverse(object => {
    const meta = object.userData;
    const isPart = detailed ? !!meta?.stage : object.parent === building;
    if (isPart) {
      parts.push({ object, meta, position: object.position.clone(), rotation: object.quaternion.clone() });
      if (meta?.stage !== 'steps') houseBounds.expandByObject(object);
    } else if (detailed && object.parent === building) object.visible = false;
    if (!object.isMesh) return;
    object.castShadow = true; object.receiveShadow = true;
    for (const material of [].concat(object.material)) {
      if (detailed && material.name === 'Pine') material.color.copy(natural);
      if (/pine|wood|timber/i.test(material.name)) wood.add(material);
    }
  });
  // The kit is the original supplied pallet mesh, extracted without remodelling.
  const palletUrl = new URL('./assets/assembly-3d/kit-pallet.glb', import.meta.url);
  palletBytes ||= bytes(palletUrl).catch(error => { palletBytes = null; throw error; });
  const palletScene = (await loader.parseAsync((await palletBytes).slice(0), '')).scene;
  const template = palletScene.getObjectByName('Kit_pack_1');
  const pallets = new THREE.Group(); pallets.name = 'Kit_Pallets'; root.add(pallets);
  const originalBox = new THREE.Box3().setFromObject(template), dimensions = originalBox.getSize(new THREE.Vector3()), centre = originalBox.getCenter(new THREE.Vector3());
  const lengthAxis = dimensions.x >= dimensions.z ? 'x' : 'z';
  for (let i = 0; i < (model.packs || 1); i++) {
    const pack = template.clone();
    pack.traverse(object => {
      if (!object.isMesh) return;
      object.geometry = object.geometry.clone();
      object.material = [].concat(object.material).map(material => material.clone());
      if (object.material.length === 1) object.material = object.material[0];
      object.castShadow = true; object.receiveShadow = true;
      for (const material of [].concat(object.material)) if (/pine|wood/i.test(material.name)) wood.add(material);
    });
    pack.position.sub(centre); pack.position.y += dimensions.y / 2;
    const wrapper = new THREE.Group(); wrapper.add(pack);
    wrapper.scale[lengthAxis] = model.packLen / dimensions[lengthAxis];
    wrapper.position[lengthAxis === 'x' ? 'z' : 'x'] = (i - ((model.packs || 1) - 1) / 2) * 1.15;
    pallets.add(wrapper);
  }
  template.traverse(object => { object.geometry?.dispose(); for (const material of object.material ? [].concat(object.material) : []) material.dispose(); });
  const palletBounds = new THREE.Box3().setFromObject(pallets);
  const bounds = houseBounds.union(palletBounds);
  const naturalColours = new Map([...wood].map(material => [material, material.color.clone()]));
  const catalogPhases = {
    Foundation: ['foundation', 0, 1], Floor: ['floor', 0, 1],
    Wall_Back: ['walls', 0, .25], Wall_Left: ['walls', .25, .5], Wall_Right: ['walls', .5, .75], Wall_Front: ['walls', .75, 1],
    Roof_Frame: ['roof', 0, .4], Roof_Left: ['roof', .4, .7], Roof_Right: ['roof', .7, 1], Joinery: ['joinery', 0, 1],
  };
  function apply(progress, selection, plan, cutaway = false) {
    const q = id => plan.amount(id, progress);
    const foundation = selection.foundation ? q('foundation') : selection.assembly ? 1 : 0;
    for (const part of parts) {
      const { object, meta } = part;
      let u = 0, visible = true;
      if (detailed) {
        const stage = meta.stage;
        let frame;
        if (stage === 'foundation') frame = 20 + foundation * 45;
        else if (stage === 'frame' || stage === 'floor') frame = 65 + q('floor') * 110;
        else if (stage === 'walls' || stage === 'gables') frame = 175 + q('walls') * 305;
        else if (stage === 'purlins' || stage === 'roof_boards') frame = 480 + clamp(q('roof') / (selection.roof ? .65 : 1)) * 105;
        else if (stage === 'roofing') { frame = 635 + clamp((q('roof') - .65) / .35) * 70; visible = selection.roof; }
        else if (stage === 'joinery') frame = 585 + q('joinery') * 50;
        else visible = false;
        const phase = stage === 'foundation' ? foundation : ['frame', 'floor'].includes(stage) ? q('floor') : ['walls', 'gables'].includes(stage) ? q('walls') : stage === 'joinery' ? q('joinery') : stage === 'roofing' ? clamp((q('roof')-.65)/.35) : q('roof');
        visible &&= phase > 0 && frame >= meta.start && !(cutaway && ['purlins', 'roof_boards', 'roofing'].includes(stage));
        u = clamp((frame - meta.start) / Math.max(1, meta.end - meta.start));
        object.position.copy(part.position).addScaledVector(conv(meta.fly || [0, 0, 0]), (1 - u) ** 3);
        object.quaternion.setFromAxisAngle(Y, (meta.spin || 0) * (1 - u) ** 3).multiply(part.rotation);
      } else {
        const [phase, from, to] = catalogPhases[object.name] || ['walls', 0, 1];
        const amount = phase === 'foundation' ? foundation : q(phase);
        u = clamp((amount - from) / (to - from));
        visible = amount > from && !(cutaway && phase === 'roof') && (selection.roof || !['Roof_Left', 'Roof_Right'].includes(object.name));
        object.position.copy(part.position); object.position.y += (1 - u) ** 3 * 1.2;
      }
      object.visible = visible;
    }
    const unpacked = selection.assembly ? q('floor') : 0;
    pallets.visible = unpacked < .999;
    pallets.position.x = selection.foundation || selection.assembly ? -4 * Math.max(foundation, unpacked) : 0;
    pallets.scale.y = 1 - unpacked * .85;
    for (const material of wood) material.color.copy(naturalColours.get(material)).lerp(dark, q('treatment'));
    root.userData.visibleParts = parts.filter(part => part.object.visible).length;
    root.userData.treatment = q('treatment');
  }
  return { root, bounds, apply, detailed };
}
