import sys, random, json
from PIL import Image, ImageDraw, ImageFilter
A='../../src/environments/assets/'
def lay(n): return Image.open(A+n+'.png').convert('RGBA')
W,H=420,300
img=Image.new('RGBA',(W,H))
d=ImageDraw.Draw(img)
top=(7,19,47); bot=(30,58,112)
for y in range(H):
    t=y/H; c=tuple(int(top[i]*(1-t)+bot[i]*t) for i in range(3)); d.line([(0,y),(W,y)],fill=c+(255,))
r=random.Random(1)
for i in range(140): d.point((r.randrange(W),r.randrange(int(H*0.6))),fill=(255,255,255,r.randrange(90,255)))
ground_y=220; cx=400-W//2
far=lay('garden_far'); img.alpha_composite(far.crop((cx,0,cx+W,far.height)),(0,ground_y-far.height+12))
mid=lay('garden_mid'); img.alpha_composite(mid.crop((cx,0,cx+W,mid.height)),(0,ground_y-250))
g=lay('garden_ground'); img.alpha_composite(g.crop((cx,0,cx+W,H-ground_y+8)),(0,ground_y-8))
L=json.load(open(A+'layout.json'))
glow=Image.new('RGBA',(W,H),(0,0,0,0)); gd=ImageDraw.Draw(glow)
for (x,y) in L['garden']['lamps']+[tuple(b) for b in L['garden']['bulbs']]:
    X=x-cx; Y=ground_y-250+y; rr=16 if (x,y) in [tuple(l) for l in L['garden']['lamps']] else 5
    gd.ellipse((X-rr,Y-rr,X+rr,Y+rr),fill=(255,200,120,90))
glow=glow.filter(ImageFilter.GaussianBlur(6)); img=Image.alpha_composite(img,glow)
sp=Image.open('../../src/characters/assets/sergio.png'); meta=json.load(open('../../src/characters/assets/sergio.json'))
def draw(fr,x,y):
    f=meta['frames'][fr]; im=sp.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h'])); img.alpha_composite(im,(x-f['ax'],y-f['ay']))
hp=meta['points']['b.stand.0.body']['head']
draw('b.stand.0.body',W//2,ground_y); draw('h.f.smile.0.f',W//2+hp[0],ground_y+hp[1])
fg=lay('garden_fg'); img.alpha_composite(fg.crop((cx+100-40,0,cx+100-40+W,fg.height)),(0,H-fg.height))
img.resize((W*3,H*3),Image.NEAREST).save(sys.argv[1])
