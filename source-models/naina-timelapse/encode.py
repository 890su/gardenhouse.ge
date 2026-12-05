"""Encode rendered PNG frames into MP4 (H.264) with the ffmpeg bundled in imageio-ffmpeg.

python encode.py renders/anim720 naina-timelapse-720p.mp4
"""
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg

frames = Path(sys.argv[1])
out = Path(sys.argv[2]) if len(sys.argv) > 2 else frames.with_suffix('.mp4')
fps = sys.argv[3] if len(sys.argv) > 3 else '30'
cmd = [imageio_ffmpeg.get_ffmpeg_exe(), '-y', '-framerate', fps, '-i', str(frames / 'frame_%04d.png'),
       '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)]
subprocess.run(cmd, check=True)
print('MP4', out, out.stat().st_size // 1024, 'KB')
