"""Copy the supplied kit mesh into a small standalone GLB; geometry is unchanged."""
import copy, json, struct
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = root / 'dist/assets/naina-race/naina.glb'
blob = source.read_bytes()
size = struct.unpack_from('<I', blob, 12)[0]
doc = json.loads(blob[20:20 + size])
binary_offset = 20 + size
binary_size = struct.unpack_from('<I', blob, binary_offset)[0]
binary = blob[binary_offset + 8:binary_offset + 8 + binary_size]
node = copy.deepcopy(next(item for item in doc['nodes'] if item.get('name') == 'Kit_pack_1'))
mesh = copy.deepcopy(doc['meshes'][node['mesh']])
accessor_ids = set()
material_ids = set()
for primitive in mesh['primitives']:
    accessor_ids.update(primitive['attributes'].values())
    if 'indices' in primitive: accessor_ids.add(primitive['indices'])
    if 'material' in primitive: material_ids.add(primitive['material'])
accessor_map = {old: new for new, old in enumerate(sorted(accessor_ids))}
view_ids = {doc['accessors'][i]['bufferView'] for i in accessor_ids}
view_map = {old: new for new, old in enumerate(sorted(view_ids))}
material_map = {old: new for new, old in enumerate(sorted(material_ids))}
out_binary = bytearray()
views = []
for old in sorted(view_ids):
    view = copy.deepcopy(doc['bufferViews'][old])
    offset = view.get('byteOffset', 0)
    while len(out_binary) % 4: out_binary.append(0)
    view['buffer'] = 0; view['byteOffset'] = len(out_binary)
    out_binary.extend(binary[offset:offset + view['byteLength']]); views.append(view)
accessors = [copy.deepcopy(doc['accessors'][i]) for i in sorted(accessor_ids)]
for accessor in accessors: accessor['bufferView'] = view_map[accessor['bufferView']]
for primitive in mesh['primitives']:
    primitive['attributes'] = {key: accessor_map[value] for key, value in primitive['attributes'].items()}
    if 'indices' in primitive: primitive['indices'] = accessor_map[primitive['indices']]
    if 'material' in primitive: primitive['material'] = material_map[primitive['material']]
node['mesh'] = 0; node.pop('extras', None)
out = {'asset': doc['asset'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [node], 'meshes': [mesh],
       'materials': [doc['materials'][i] for i in sorted(material_ids)], 'accessors': accessors,
       'bufferViews': views, 'buffers': [{'byteLength': len(out_binary)}]}
encoded = json.dumps(out, separators=(',', ':')).encode()
while len(encoded) % 4: encoded += b' '
while len(out_binary) % 4: out_binary.append(0)
result = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(encoded) + 8 + len(out_binary))
result += struct.pack('<II', len(encoded), 0x4E4F534A) + encoded
result += struct.pack('<II', len(out_binary), 0x004E4942) + out_binary
target = root / 'dist/assets/assembly-3d/kit-pallet.glb'
target.write_bytes(result)
print(f'{target}: {len(result)} bytes, original kit geometry preserved')
