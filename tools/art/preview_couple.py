import sys
from pixkit import contact_sheet
from characters import couple_hug, couple_walk
L=[]
for f in range(4): L.append((f'hug{f}', couple_hug(f, False)))
L.append(('hugblink', couple_hug(0, True)))
for f in range(4): L.append((f'walk{f}', couple_walk(f, False)[0]))
contact_sheet(L, sys.argv[1], scale=6, cols=5)
