"""Build the resting variant from public/models/lili-cat.glb (Python 3, no dependencies).

Coordinates are the original mesh bind coordinates. X crosses the face,
increasing Y points toward the nose, and increasing Z points toward the floor.
The original file is retained alongside the variant. Coat UVs, materials,
joint hierarchy and Walk are copied from it.
"""
from collections import Counter, defaultdict
import json
import math
from pathlib import Path
import struct
import sys

MODELS = Path(__file__).resolve().parents[1] / 'public' / 'models'
source = (MODELS / 'lili-cat.glb').read_bytes()
json_size = struct.unpack_from('<I', source, 12)[0]
model = json.loads(source[20:20 + json_size])
binary = bytearray(source[28 + json_size:])
mesh = model['meshes'][0]
materials = model['materials']


def read(index, fmt):
    accessor = model['accessors'][index]
    view = model['bufferViews'][accessor['bufferView']]
    offset = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    return list(struct.iter_unpack(fmt, binary[offset:offset + accessor['count'] * struct.calcsize(fmt)]))


def append_positions(values):
    index = len(model['accessors'])
    accessor = {'componentType': 5126, 'type': 'VEC3', 'count': len(values)}
    active = [(i, value) for i, value in enumerate(values) if any(value)]
    accessor['min'] = [min(axis) for axis in zip(*values)]
    accessor['max'] = [max(axis) for axis in zip(*values)]
    if len(active) == len(values):
        accessor['bufferView'] = append_view(b''.join(struct.pack('<3f', *value) for value in values))
    elif active:
        indices = append_view(b''.join(struct.pack('<H', i) for i, _ in active))
        vectors = append_view(b''.join(struct.pack('<3f', *value) for _, value in active))
        accessor['sparse'] = {
            'count': len(active), 'indices': {'bufferView': indices, 'componentType': 5123},
            'values': {'bufferView': vectors},
        }
    model['accessors'].append(accessor)
    return {'POSITION': index}


def append_view(data):
    binary.extend(b'\0' * (-len(binary) % 4))
    index = len(model['bufferViews'])
    model['bufferViews'].append({'buffer': 0, 'byteOffset': len(binary), 'byteLength': len(data)})
    binary.extend(data)
    return index


def ease(value):
    t = max(0, min(1, value))
    return t * t * (3 - 2 * t)


def lid_seam(x):
    u = (abs(x) - 30.0) / 10.1
    return -11139.0 - 4.6 * u, -19084.8 - 1.65 * u * u


def closed_rim(x, y, z):
    seam_y, seam_z = lid_seam(x)
    # Reuse the dark rim as the line where the lids meet. Its open shape
    # already tapers at the corners, so no additional material is needed.
    thickness = (z + 19087) * .035
    return 0, seam_y + .40 - y, seam_z + thickness - z


def eyelids(primitive, coords):
    # UV seams duplicate positions. Weld the topology for ring detection
    # without changing the shipped vertex buffer or its UVs.
    welded = []
    remap = []
    for point in coords:
        matched = next((i for i, other in enumerate(welded) if math.dist(other, point) < .024), None)
        if matched is None:
            matched = len(welded)
            welded.append(point)
        remap.append(matched)

    indices = [remap[i] for (i,) in read(primitive['indices'], '<H')]
    edges = Counter()
    for i in range(0, len(indices), 3):
        a, b, c = indices[i:i + 3]
        for x, y in ((a, b), (b, c), (c, a)):
            if x != y:
                edges[tuple(sorted((x, y)))] += 1
    links = defaultdict(set)
    for (a, b), count in edges.items():
        if count == 1:
            links[a].add(b)
            links[b].add(a)

    rings = {-1: [], 1: []}
    while links:
        connected = set()
        queue = [next(iter(links))]
        while queue:
            vertex = queue.pop()
            connected.add(vertex)
            queue.extend(links.pop(vertex, set()) - connected)
        points = [welded[i] for i in connected]
        if len(points) >= 8:
            rings[-1 if points[0][0] < 0 else 1].append(points)

    # The opening is a thick rim, so its vertex loop has no boundary edges.
    # These are landmarks along its exposed inner edge in bind coordinates,
    # expressed relative to the center of the face for readability.
    landmarks = [
        (20.8, 3.7, .4), (21.4, 2.5, -2.1), (21.6, 4.6, 2.9),
        (23.0, 1.4, -4.4), (23.9, 5.0, 5.2), (25.7, .1, -5.9),
        (27.0, 4.9, 7.0), (29.3, -1.6, -6.1), (30.3, 4.0, 7.9),
        (33.2, 2.4, 7.9), (33.3, -3.1, -4.9), (35.3, 0, 7.2),
        (37.1, -3.7, -2.4), (37.1, -2.1, 5.7), (38.8, -3.2, 3.4),
        (39.2, -3.6, .6),
    ]
    assert all(len(paths) == 1 for paths in rings.values()), 'Expected one exterior edge per lid'
    inner_rings = {
        side: [
            min(welded, key=lambda pt: math.dist(pt, (x * side, y - 11140, z - 19087)))
            for x, y, z in landmarks
        ]
        for side in (-1, 1)
    }
    result = []
    for x, y, z in coords:
        side = -1 if x < 0 else 1
        outer = rings[side][0]
        inner = inner_rings[side]
        point = (x, y, z)
        to_inner = min(math.dist(point, other) for other in inner)
        to_outer = min(math.dist(point, other) for other in outer)
        influence = ease(to_outer / (to_outer + to_inner))
        # Close along a shallow curved crease. Use one forward plane
        # along each crease so the two lid boundaries actually meet.
        seam_y, seam_z = lid_seam(x)
        result.append((0, (seam_y - y) * influence, (seam_z - z) * influence))
    return result


def cheek(x, y, z, side):
    # Local cheek volume displaces inward and along the jaw when loaded.
    distance = ((x * side - 40) / 20) ** 2 + ((y + 11152) / 28) ** 2 + ((z + 19064) / 20) ** 2
    weight = max(0, 1 - distance) ** 2
    return (-side * 3.8 * weight, -.8 * weight, -1.6 * weight)


def eyelid_normals(primitive, coords, deltas):
    # Apply the change in geometric normal to the authored smooth normal
    # instead of replacing its UV-seam and material-boundary shading.
    original = read(primitive['attributes']['NORMAL'], '<3f')
    indices = [i for (i,) in read(primitive['indices'], '<H')]
    closed = [tuple(a + b for a, b in zip(point, delta)) for point, delta in zip(coords, deltas)]

    def normals(positions):
        sums = defaultdict(lambda: [0., 0., 0.])
        keys = [tuple(round(c, 1) for c in point) for point in coords]
        for j in range(0, len(indices), 3):
            a, b, c = indices[j:j + 3]
            u = [positions[b][k] - positions[a][k] for k in range(3)]
            v = [positions[c][k] - positions[a][k] for k in range(3)]
            cross = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
            for index in (a, b, c):
                row = sums[keys[index]]
                for k, value in enumerate(cross):
                    row[k] += value
        return [sums[key] for key in keys]

    def unit(v):
        norm = math.hypot(*v)
        return tuple(c / norm for c in v) if norm > 1e-8 else (0., 0., 0.)

    result = []
    for authored, before, after in zip(original, normals(coords), normals(closed)):
        # Restrict the normal change where the lid folds into the crease.
        changed = unit(tuple(n + .65 * (b - a) for n, a, b in zip(authored, unit(before), unit(after))))
        result.append(tuple(n - original for n, original in zip(changed, authored)))
    return result


def smooth_joint_bands(primitive):
    attributes = primitive['attributes']
    joints = read(attributes['JOINTS_0'], '<4B')
    weights = read(attributes['WEIGHTS_0'], '<4f')
    view = model['bufferViews'][model['accessors'][attributes['WEIGHTS_0']]['bufferView']]
    shoulder = ({8, 9}, {8, 12}, {9, 10}, {12, 13}, {8, 15}, {15, 16})
    haunch = ({6, 28}, {6, 32}, {28, 29}, {32, 33}, {29, 30}, {33, 34})
    for i, (indices, original) in enumerate(zip(joints, weights)):
        adjusted = list(original)
        for band in (*shoulder, *haunch):
            pair = [k for k, joint in enumerate(indices) if joint in band and adjusted[k] > .025]
            if len(pair) != 2:
                continue
            a, b = pair
            total = adjusted[a] + adjusted[b]
            t = adjusted[a] / total
            transfer = (0.5 - t) * (4 * t * (1 - t)) * total * .18
            adjusted[a] += transfer
            adjusted[b] -= transfer
        struct.pack_into('<4f', binary, view['byteOffset'] + 16 * i, *adjusted)


coat = next(p for p in mesh['primitives'] if materials[p['material']]['name'] == 'Lili_Coat')
smooth_joint_bands(coat)
positions = read(coat['attributes']['POSITION'], '<3f')
mesh['weights'] = [0, 0, 0]
mesh['extras'] = {'targetNames': ['Eyelids', 'LeftCheek', 'RightCheek']}
neutral = append_positions([(0, 0, 0)] * len(positions))
for primitive in mesh['primitives']:
    material = materials[primitive['material']]['name']
    coords = read(primitive['attributes']['POSITION'], '<3f')
    zero = neutral if primitive is coat else append_positions([(0, 0, 0)] * len(coords))
    targets = [zero, zero, zero]
    if material == 'Lili_Eyelid':
        lid_delta = eyelids(primitive, coords)
        targets[0] = append_positions(lid_delta)
        if '--surface-rest' in sys.argv:
            normals = append_positions(eyelid_normals(primitive, coords, lid_delta))
            targets[0]['NORMAL'] = normals['POSITION']
    elif material == 'Lili_Eye_Rim':
        targets[0] = append_positions([closed_rim(*point) for point in coords])
    elif material in {'Lili_Eye_Iris', 'Lili_Eye_Pupil'}:
        # Draw the eyeball behind the advancing skin. Keep its silhouette
        # and orientation intact instead of flattening the iris into a stripe.
        targets[0] = append_positions([(0, -17, 0)] * len(coords))
    elif primitive is coat:
        targets[1:] = [append_positions([cheek(*point, side) for point in coords]) for side in (-1, 1)]
    primitive['targets'] = targets

model['buffers'][0]['byteLength'] = len(binary)
header = json.dumps(model, separators=(',', ':')).encode()
header += b' ' * (-len(header) % 4)
binary += b'\0' * (-len(binary) % 4)
asset = struct.pack('<4sII', b'glTF', 2, 28 + len(header) + len(binary))
asset += struct.pack('<I4s', len(header), b'JSON') + header
asset += struct.pack('<I4s', len(binary), b'BIN\0') + binary
name = 'lili-cat-surface-rest.glb' if '--surface-rest' in sys.argv else 'lili-cat-rest.glb'
(MODELS / name).write_bytes(asset)
