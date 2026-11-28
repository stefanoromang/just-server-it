"""Rebuild app artwork from the supplied original; no generated substitute."""
from pathlib import Path
from PIL import Image, ImageDraw
import subprocess
import tempfile

root = Path(__file__).resolve().parent.parent
source = root / 'assets/brand/original.jpeg'
output = root / 'assets/brand'
image = Image.open(source).convert('RGBA')
assert image.size == (2752, 1536), 'Review the crop if the source artwork changes.'
image = image.crop(tuple(round(value * 2752 / 2000) for value in (558, 110, 1444, 996)))
image = image.resize((886, 886), Image.Resampling.LANCZOS)
mask = Image.new('L', image.size)
ImageDraw.Draw(mask).rounded_rectangle((3, 3, 882, 882), radius=210, fill=255)
image.putalpha(mask)
image.resize((1024, 1024), Image.Resampling.LANCZOS).save(output / 'app-icon.png')
image.resize((256, 256), Image.Resampling.LANCZOS).save(output / 'logo.png')
with tempfile.TemporaryDirectory(prefix='jss-icon-', dir='/private/var/folders/sc/gbz1866d7b30rzfgf283fcj00000gn/T/opencode') as scratch:
    iconset = Path(scratch) / 'AppIcon.iconset'
    iconset.mkdir()
    for size in [16, 32, 128, 256, 512]:
        for scale in [1, 2]:
            name = f'icon_{size}x{size}' + ('@2x' if scale == 2 else '') + '.png'
            image.resize((size * scale, size * scale), Image.Resampling.LANCZOS).save(iconset / name)
    subprocess.run(['iconutil', '-c', 'icns', str(iconset), '-o', str(output / 'app.icns')], check=True)
print('Logo, 1024px artwork and macOS icon rebuilt from the user-supplied image.')
