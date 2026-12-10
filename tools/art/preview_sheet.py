import sys, json
from PIL import Image
from pixkit import Layer, contact_sheet
import numpy as np
L=[]
for p in sys.argv[2:]:
    im=Image.open(p+'.png').convert('RGBA'); meta=json.load(open(p+'.json'))
    for k,f in meta['frames'].items():
        c=np.array(im.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h'])))
        l=Layer(f['w'],f['h']); l.a[:]=c; L.append((k,l))
contact_sheet(L, sys.argv[1], scale=5, cols=10)
