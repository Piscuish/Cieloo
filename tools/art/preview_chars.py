import sys
from pixkit import contact_sheet, Layer
from characters import compose
out = []
for kind, poses in (('sergio', ['stand','scratch','shy','chest','offer','open','catch_ready','catch','wave','walk_r','stand_r','reach_r','release_r','sit_r']),
                    ('cielo', ['stand','clasp','happy','wave','shy','walk_r','stand_r','reach_r','release_r','sit_r'])):
    for pose in poses:
        expr = 'smile'
        l, pts, fac = compose(kind, pose, 0, expr, False)
        out.append((f'{kind[0]}:{pose}', l))
for kind in ('sergio','cielo'):
    for e in ['neutral','smile','nervous','blush','happy','talk','soft','surprised']:
        l,_,_ = compose(kind, 'stand', 0, e, False)
        out.append((f'{kind[0]}:{e}', l))
    l,_,_ = compose(kind, 'stand', 0, 'smile', True); out.append((f'{kind[0]}:blink', l))
for f in range(4):
    l,_,_ = compose('sergio','walk_r',f,'smile',False); out.append((f'sw{f}', l))
    l,_,_ = compose('cielo','walk_r',f,'smile',False); out.append((f'cw{f}', l))
contact_sheet(out, sys.argv[1], scale=5, cols=10)
