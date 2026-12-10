import sys, glob, os
from PIL import Image, ImageDraw
d, out, cols, sc = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
files = sorted(glob.glob(os.path.join(d, '*.png')))
if len(sys.argv) > 5: files = [f for f in files if any(k in os.path.basename(f) for k in sys.argv[5].split(','))]
ims = [Image.open(f).convert('RGB') for f in files]
w, h = int(ims[0].width * sc), int(ims[0].height * sc)
rows = (len(ims) + cols - 1) // cols
M = Image.new('RGB', (cols * (w + 6), rows * (h + 18)), (40, 40, 40))
dr = ImageDraw.Draw(M)
for i, (f, im) in enumerate(zip(files, ims)):
    x, y = (i % cols) * (w + 6), (i // cols) * (h + 18)
    M.paste(im.resize((w, h), Image.LANCZOS), (x, y + 16))
    dr.text((x + 2, y + 2), os.path.basename(f)[:-4], fill=(255, 255, 255))
M.save(out)
