"""Right-sized image files for phones. Same pictures, same crops: only the pixel width changes.

    python3 tools/img-variants.py            # 960 px size and blog covers, logo files
    python3 tools/img-variants.py --cdn DIR  # also convert the media-library photos downloaded into DIR (see CDN_PHOTOS)

Every file is resampled from the largest copy we have (Lanczos), never from a smaller one, and saved as WebP at
quality 86 (method 6), which keeps fine detail such as siding lines and door ribs: compare a 1:1 crop before shipping a new one.
Files that already exist are left alone, so a run only fills gaps.
"""
import sys, os, glob
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
Q = 86

# Photos that used to load from the outside media library (P() in src/data.mjs): original file name -> local name.
CDN_PHOTOS = {
    '6a2a2477d119f1993ac2e0a7.png': 'p-garage',
    '68c762f213643f23b5a6a458.jpeg': 'p-workshop',
    '6a2a23f961b1ee5d8875bb05.png': 'p-barn',
    '6a2b36489bdda92b22da3e1f.webp': 'p-carport',
    '69646cfa98efbd0448039ee4.png': 'p-barn30x20',
}


def save(im, w, out):
    if os.path.exists(out):
        return
    h = round(im.height * w / im.width)
    r = im if w == im.width else im.resize((w, h), Image.LANCZOS)
    r.save(out, 'WEBP', quality=Q, method=6)
    print('wrote', os.path.relpath(out, ROOT), r.size, os.path.getsize(out))


def main():
    data = open(os.path.join(ROOT, '..', 'src', 'data.mjs'), encoding='utf8').read()
    used = lambda key, helper: f"{helper}('{key}'" in data   # only pictures src/data.mjs actually lists
    # size covers (C() in src/data.mjs): 960 from the 1920 master
    for big in sorted(glob.glob(os.path.join(ROOT, 'covers', '*-1920.webp'))):
        if not used(os.path.basename(big)[:-len('-1920.webp')], 'C'):
            continue
        with Image.open(big) as im:
            save(im.convert('RGB'), 960, big.replace('-1920.webp', '-960.webp'))
    # blog covers (B() in src/data.mjs): 960 from the 1280
    for big in sorted(glob.glob(os.path.join(ROOT, 'blog', '*-1280.webp'))):
        if used(os.path.basename(big)[:-len('-1280.webp')], 'B'):
            with Image.open(big) as im:
                save(im.convert('RGB'), 960, big.replace('-1280.webp', '-960.webp'))
    # logo for white backgrounds: shown 116 to 166 px wide, so 307 and 531 px cover 1x to 3x screens. Lossless: edges stay sharp.
    # Those two widths are the ones whose rounded heights keep the master's 791:286 shape almost exactly (off by under 0.01 px at
    # 60 px tall): the logo is drawn at a fixed height with width:auto, so any other width would nudge the menu beside it.
    with Image.open(os.path.join(ROOT, 'brand', 'logo-light.png')) as im:
        for w in (307, 531):
            out = os.path.join(ROOT, 'brand', f'logo-light-{w}.webp')
            if not os.path.exists(out):
                im.convert('RGBA').resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(out, 'WEBP', lossless=True, quality=100, method=6)
                print('wrote', out, os.path.getsize(out))
    if '--cdn' in sys.argv:
        src = sys.argv[sys.argv.index('--cdn') + 1]
        for name, key in CDN_PHOTOS.items():
            path = os.path.join(src, name)
            with Image.open(path) as im:
                if im.format == 'WEBP':   # already a small WebP: copy the bytes, no second encode
                    out = os.path.join(ROOT, 'covers', f'{key}-{im.width}.webp')
                    if not os.path.exists(out):
                        with open(path, 'rb') as a, open(out, 'wb') as b:
                            b.write(a.read())
                        print('copied', out)
                    continue
                im = im.convert('RGB')
                for w in (640, 960, 1280):
                    if w < im.width:
                        save(im, w, os.path.join(ROOT, 'covers', f'{key}-{w}.webp'))
                save(im, im.width, os.path.join(ROOT, 'covers', f'{key}-{im.width}.webp'))   # full size, never enlarged


if __name__ == '__main__':
    main()
