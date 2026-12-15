# Background removal with the IS-Net model (same model rembg uses), via onnxruntime.
import sys, numpy as np, onnxruntime as ort, os
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
x = np.asarray(im.resize((1024, 1024), Image.LANCZOS)).astype(np.float32) / 255
x = (x - 0.5) / 1.0
x = x.transpose(2, 0, 1)[None]
s = ort.InferenceSession(os.path.expanduser('~/.u2net/isnet-general-use.onnx'), providers=['CPUExecutionProvider'])
y = s.run(None, {s.get_inputs()[0].name: x})[0][0, 0]
y = (y - y.min()) / (y.max() - y.min())
m = Image.fromarray((y * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS)
out = im.copy(); out.putalpha(m)
bb = m.point(lambda v: 255 if v > 20 else 0).getbbox(); out = out.crop(bb)
out.save(dst); print(dst, out.size, 'bbox', bb, 'orig', im.size)
