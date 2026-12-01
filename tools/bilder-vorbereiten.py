#!/usr/bin/env python3
"""Bilder vorbereiten (einmalig bzw. wenn neue Bilder dazukommen).

- Stellt das Logo-Zeichen (das "C") aus src/assets/logo-quelle/logo-quelle-banner.png frei
- Erzeugt Favicons, Apple-Touch-Icon, App-Icons
- Wandelt Bewertungs-Screenshots aus src/assets/bewertungen-quelle/ in WebP + JPG (ohne EXIF)
- Misst die Logofarben (Ausgabe für FARBEN.md)

Aufruf:  python3 tools/bilder-vorbereiten.py
Benötigt: Python 3 mit Pillow und numpy (nur zum Vorbereiten, nicht für die Website).
"""
import glob
import os
from collections import Counter

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, "src", "assets")
NAVY = (7, 11, 24)


def logo_freistellen():
    src = os.path.join(A, "logo-quelle", "logo-quelle-banner.png")
    im = np.asarray(Image.open(src).convert("RGB")).astype(float)
    reg = im[:, :740]
    m = (reg[:, :, 2] > 140) & (reg[:, :, 1] > 60)
    ys, xs = np.where(m)
    x0, x1, y0, y1 = xs.min() - 14, xs.max() + 14, ys.min() - 14, ys.max() + 14
    crop = im[y0:y1, x0:x1]
    bg = np.median(np.concatenate([crop[:4].reshape(-1, 3), crop[-4:].reshape(-1, 3)]), axis=0)
    d = np.clip((crop - bg).max(axis=2) / (255 - bg.max()), 0, 1)
    a = np.clip((d - 0.06) / 0.6, 0, 1)
    col = np.where(a[..., None] > 0.01, (crop - (1 - a[..., None]) * bg) / np.maximum(a[..., None], 0.01), 0)
    out = np.dstack([np.clip(col, 0, 255), a * 255]).astype(np.uint8)
    mark = Image.fromarray(out, "RGBA")
    # quadratisch machen
    s = max(mark.size)
    sq = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    sq.paste(mark, ((s - mark.width) // 2, (s - mark.height) // 2))
    img = os.path.join(A, "img")
    for size in (48, 96, 144, 288):
        r = sq.resize((size, size), Image.LANCZOS)
        r.save(os.path.join(img, f"logo-zeichen-{size}.png"), optimize=True)
        r.save(os.path.join(img, f"logo-zeichen-{size}.webp"), quality=90, method=6)
    sq.save(os.path.join(img, "logo-zeichen.png"), optimize=True)

    # Icons auf dunklem Grund (gut sichtbar in Browser-Tabs, hell und dunkel)
    def icon(size, pad=0.16, rund=True):
        base = Image.new("RGBA", (size, size), NAVY + (255,))
        if rund:
            mask = Image.new("L", (size, size), 0)
            from PIL import ImageDraw
            ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.22), fill=255)
            base.putalpha(mask)
        inner = int(size * (1 - 2 * pad))
        m2 = sq.resize((inner, inner), Image.LANCZOS)
        base.alpha_composite(m2, ((size - inner) // 2, (size - inner) // 2))
        return base

    icon(32, 0.08).save(os.path.join(img, "favicon-32.png"), optimize=True)
    icon(180, 0.16, rund=False).convert("RGB").save(os.path.join(img, "apple-touch-icon.png"), optimize=True)
    icon(192).save(os.path.join(img, "icon-192.png"), optimize=True)
    icon(512).save(os.path.join(img, "icon-512.png"), optimize=True)
    icon(48, 0.08).save(os.path.join(img, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
    print("Logo freigestellt, Icons erzeugt.")


def farben_messen():
    src = os.path.join(A, "logo-quelle", "logo-quelle-banner.png")
    im = Image.open(src).convert("RGB")
    icon = np.asarray(im.crop((300, 140, 710, 500))).reshape(-1, 3)
    hell = icon[icon.sum(axis=1) > 300]
    c = Counter(tuple((p // 4 * 4).tolist()) for p in hell)
    print("Häufigste Farben im Logo-Zeichen:")
    for col, n in c.most_common(8):
        print("  #%02X%02X%02X" % col, n)
    print("Hintergrund oben links:", "#%02X%02X%02X" % im.getpixel((20, 20)))
    print("Hintergrund Mitte unten:", "#%02X%02X%02X" % im.getpixel((1000, 650)))


def bewertungen():
    qdir = os.path.join(A, "bewertungen-quelle")
    zdir = os.path.join(A, "bewertungen")
    for f in sorted(glob.glob(os.path.join(qdir, "*.*"))):
        name = os.path.splitext(os.path.basename(f))[0]
        im = Image.open(f).convert("RGB")  # EXIF/Metadaten werden dabei verworfen
        for w in (540, 1080):
            if im.width < w and w != 1080:
                continue
            ww = min(w, im.width)
            h = round(im.height * ww / im.width)
            r = im.resize((ww, h), Image.LANCZOS)
            r.save(os.path.join(zdir, f"{name}-{ww}.webp"), quality=82, method=6)
            r.save(os.path.join(zdir, f"{name}-{ww}.jpg"), quality=82, optimize=True, progressive=True)
        print("Bewertung:", name, im.size)


if __name__ == "__main__":
    logo_freistellen()
    farben_messen()
    bewertungen()
