"""Exporta las hojas de Sergio, Cielo y pareja a src/characters/assets."""
from pathlib import Path
from pixkit import Sheet, Layer
import characters as ch

OUT = Path(__file__).resolve().parents[2] / 'src' / 'characters' / 'assets'
EXPRS = ['neutral', 'smile', 'nervous', 'blush', 'happy', 'talk', 'soft', 'surprised']
POSES = {
    'sergio': {'stand': 2, 'scratch': 2, 'shy': 2, 'chest': 2, 'offer': 2, 'open': 1, 'catch_ready': 1, 'catch': 2,
               'wave': 2, 'walk_r': 4, 'stand_r': 1, 'reach_r': 1, 'release_r': 2, 'sit_r': 1, 'step_r': 1},
    'cielo': {'stand': 2, 'clasp': 2, 'happy': 2, 'wave': 2, 'shy': 2, 'walk_r': 4, 'stand_r': 1, 'reach_r': 1,
              'release_r': 2, 'sit_r': 1, 'step_r': 1},
}


def build(kind: str):
    sh = Sheet(kind)
    head_fn = ch.sergio_head if kind == 'sergio' else ch.cielo_head
    for facing in ('f', 'r'):
        for e in EXPRS:
            for blink in (0, 1):
                b, f = head_fn(facing, e, bool(blink))
                if b.mask().any():
                    sh.add(f'h.{facing}.{e}.{blink}.b', b, ch.AX, ch.AY)
                sh.add(f'h.{facing}.{e}.{blink}.f', f, ch.AX, ch.AY)
    for pose, n in POSES[kind].items():
        for i in range(n):
            parts = ch.parts(kind, pose, i)
            pts = dict(parts['points'])
            pts['head'] = (ch.AX + parts['head'][0], ch.AY + parts['head'][1])
            for layer in ('behind', 'body', 'fore'):
                l = parts[layer]
                if layer != 'body' and not l.mask().any():
                    continue
                sh.add(f'b.{pose}.{i}.{layer}', l, ch.AX, ch.AY, pts if layer == 'body' else None)
        sh.anim(pose, [f'b.{pose}.{i}' for i in range(n)], 8 if pose.startswith('walk') else 2)
    sh.write(OUT)
    print(kind, len(sh.frames), 'fotogramas')


def build_couple():
    sh = Sheet('couple')
    for f in range(4):
        for blink in (0, 1):
            l = ch.couple_hug(f, bool(blink))
            sh.add(f'hug.{f}.{blink}', l, 36, ch.AY)
    for f in range(4):
        for blink in (0, 1):
            l, (hx, hy) = ch.couple_walk(f, bool(blink))
            sh.add(f'walk.{f}.{blink}', l, 4 + 13 + 24, ch.AY, {'clasp': (round(hx), round(hy))})
    sh.anim('hug', [f'hug.{f}.0' for f in range(4)], 1.6)
    sh.anim('walk', [f'walk.{f}.0' for f in range(4)], 8)
    sh.write(OUT)
    print('couple', len(sh.frames), 'fotogramas')


if __name__ == '__main__':
    build('sergio')
    build('cielo')
    build_couple()
