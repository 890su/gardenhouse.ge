"""Finish the timelapse: crossfade the last 3D frame into the house on the photographic background.

python compose_ending.py            -> renders/video/frame_####.png, poster.jpg
Then: python encode.py renders/video naina-timelapse-720p.mp4
"""
import json
import shutil
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ANIM = HERE / 'renders' / 'anim720'
OUT = HERE / 'renders' / 'video'
match = json.loads((HERE / 'camera_match.json').read_text(encoding='utf-8'))
PW, PH = match['image']
CROP_Y0 = 110                       # same crop as naina_timelapse.py
CROP_H = round(PW * 9 / 16)
FADE, HOLD, ZOOM = 36, 105, 0.035   # 1.2 s crossfade, 3.5 s hold with a slow 3.5 % push-in

frames = sorted(ANIM.glob('frame_*.png'))
size = Image.open(frames[0]).size
OUT.mkdir(parents=True, exist_ok=True)
for old in OUT.glob('frame_*.png'):
    old.unlink()
for i, src in enumerate(frames, 1):
    shutil.copyfile(src, OUT / f'frame_{i:04d}.png')

plate = Image.open(HERE / 'source' / 'naina-empty.png').convert('RGBA')
plate = plate.crop((0, CROP_Y0, PW, CROP_Y0 + CROP_H)).resize(size, Image.LANCZOS)
house = Image.open(HERE / 'renders' / 'final' / 'plate_house.png').convert('RGBA').resize(size, Image.LANCZOS)
comp = plate.copy()
comp.alpha_composite(house)
comp = comp.convert('RGB')
last = Image.open(frames[-1]).convert('RGB')


def zoom(img, k):
    w, h = img.size
    cw, ch = w / (1 + k), h / (1 + k)
    box = ((w - cw) / 2, (h - ch) * 0.55, (w + cw) / 2, (h - ch) * 0.55 + ch)
    return img.resize((w, h), Image.LANCZOS, box=box)


n = len(frames)
for k in range(1, FADE + HOLD + 1):
    t = min(1.0, k / FADE)
    t = t * t * (3 - 2 * t)                      # smoothstep
    z = ZOOM * k / (FADE + HOLD)
    frame = Image.blend(zoom(last, z), zoom(comp, z), t)
    frame.save(OUT / f'frame_{n + k:04d}.png')
comp.save(HERE / 'poster.jpg', quality=88)
zoom(comp, ZOOM).save(HERE / 'renders' / 'final' / 'end_frame.png')
print('FRAMES', n + FADE + HOLD, 'seconds', round((n + FADE + HOLD) / 30, 1))
