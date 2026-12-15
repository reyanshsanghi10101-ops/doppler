# Finds the coffee surface in the hero cup photo: the dark, saturated blob inside the cup rim.
import sys, json
from PIL import Image
import numpy as np
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float) / 255
h, w, _ = im.shape
r, g, b = im[..., 0], im[..., 1], im[..., 2]
mx = im.max(2); mn = im.min(2); sat = (mx - mn) / (mx + 1e-6)
# crema: warm brown, mid luminance; wood is darker/redder, cup is pale
lum = 0.3 * r + 0.59 * g + 0.11 * b
cup = (lum > 0.62)  # pale ceramic
from scipy import ndimage
pale = ndimage.binary_opening(cup, iterations=2)
lab, n = ndimage.label(pale)
big = lab == (1 + np.argmax(ndimage.sum(pale, lab, range(1, n + 1))))
hole = ndimage.binary_fill_holes(big) & ~big
lab2, n2 = ndimage.label(hole)
m = lab2 == (1 + np.argmax(ndimage.sum(hole, lab2, range(1, n2 + 1))))
ys, xs = np.nonzero(m)
cx, cy = xs.mean(), ys.mean()
rx = (np.percentile(xs, 99.5) - np.percentile(xs, 0.5)) / 2; ry = (np.percentile(ys, 99.5) - np.percentile(ys, 0.5)) / 2
out = {'w': w, 'h': h, 'cx': round(cx / w, 4), 'cy': round(cy / h, 4), 'rx': round(rx / w, 4), 'ry': round(ry / h, 4)}
print(json.dumps(out))
if len(sys.argv) > 2:
    vis = Image.open(sys.argv[1]).convert('RGB'); from PIL import ImageDraw; d = ImageDraw.Draw(vis)
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], outline=(0, 255, 0), width=3); vis.save(sys.argv[2])
