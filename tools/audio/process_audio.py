"""
Procesa el audio generado con ElevenLabs (copias originales en ../_audio_raw)
y escribe versiones optimizadas en src/audio/assets/{music,sfx}.

- Música y ambientes: normalización de sonoridad y bucle sin costura
  (los últimos segundos se funden con los primeros).
- Efectos: recorte de silencio inicial, normalización de pico y fundido final.

No llama a ninguna API: trabaja solo con archivos locales.
Uso: python tools/audio/process_audio.py [carpeta_raw]
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
RAW = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / '_audio_raw'
OUT = ROOT / 'src' / 'audio' / 'assets'
FFMPEG = 'ffmpeg'
SR = 44100

MUSIC = {
    'm1-jardin': dict(lufs=-19, xfade=4.0),
    'm2-regalos': dict(lufs=-20, xfade=3.0),
    'm3-celebracion': dict(lufs=-19, xfade=3.0),
    'm4-farolillos': dict(lufs=-19, xfade=4.0),
    'm5-final': dict(lufs=-20, xfade=6.0),
}
AMBIENCE = {
    'jardin-ambiente': dict(lufs=-28, xfade=2.5),
    'lago-final': dict(lufs=-26, xfade=3.0),
    'pasos-muelle': dict(lufs=-24, xfade=0.6),
}
SFX = ['latido', 'particulas', 'estrella', 'atrapar', 'elegir', 'celebracion', 'lazo', 'caja',
       'florecer', 'peluche', 'sobre-carta', 'farolillo', 'subir-bote']


def ffmpeg_exe() -> str:
    for cand in ['ffmpeg', r'C:/Users/SergioM/AppData/Local/Microsoft/WinGet/Links/ffmpeg.exe']:
        try:
            subprocess.run([cand, '-version'], capture_output=True, check=True)
            return cand
        except Exception:
            continue
    raise SystemExit('ffmpeg no encontrado')


def decode(path: Path) -> np.ndarray:
    raw = subprocess.run([FFMPEG, '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()


def encode(x: np.ndarray, path: Path, kbps: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    x = np.clip(x, -1, 1).astype(np.float32)
    subprocess.run([FFMPEG, '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-',
                    '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', str(path)], input=x.tobytes(), check=True)


def loudness(x: np.ndarray) -> float:
    """Aproximación de LUFS integrado (filtro K simplificado + compuerta)."""
    from scipy.signal import lfilter
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1, -1.99004745483398, 0.99007225036621]
    y = lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)
    blk = int(0.4 * SR)
    hop = int(0.1 * SR)
    ms = [np.mean(np.sum(y[i:i + blk] ** 2, axis=1)) for i in range(0, max(1, len(y) - blk), hop)]
    ms = np.array(ms) + 1e-12
    l = -0.691 + 10 * np.log10(ms)
    g = ms[l > -70]
    if len(g) == 0:
        return -70.0
    rel = -0.691 + 10 * np.log10(np.mean(g)) - 10
    g2 = ms[(l > -70) & (l > rel)]
    return float(-0.691 + 10 * np.log10(np.mean(g2 if len(g2) else g)))


def gain_to(x: np.ndarray, lufs: float, peak_db: float = -1.5) -> np.ndarray:
    g = 10 ** ((lufs - loudness(x)) / 20)
    y = x * g
    pk = np.max(np.abs(y)) + 1e-9
    lim = 10 ** (peak_db / 20)
    if pk > lim:
        y *= lim / pk
    return y


def seamless_loop(x: np.ndarray, xfade: float) -> np.ndarray:
    n = int(xfade * SR)
    if len(x) < 3 * n:
        return x
    head, body, tail = x[:n], x[n:-n], x[-n:]
    t = np.linspace(0, 1, n, dtype=np.float32)[:, None]
    # potencia constante
    mixed = tail * np.cos(t * np.pi / 2) + head * np.sin(t * np.pi / 2)
    return np.concatenate([mixed, body])


def trim_start(x: np.ndarray, thr_db: float = -48) -> np.ndarray:
    env = np.max(np.abs(x), axis=1)
    idx = np.argmax(env > 10 ** (thr_db / 20))
    return x[max(0, idx - int(0.004 * SR)):]


def trim_end(x: np.ndarray, thr_db: float = -56) -> np.ndarray:
    env = np.max(np.abs(x), axis=1)
    above = np.where(env > 10 ** (thr_db / 20))[0]
    if len(above) == 0:
        return x
    return x[:min(len(x), above[-1] + int(0.05 * SR))]


def fade(x: np.ndarray, fin: float = 0.0, fout: float = 0.0) -> np.ndarray:
    y = x.copy()
    if fin > 0:
        n = min(len(y), int(fin * SR))
        y[:n] *= np.linspace(0, 1, n)[:, None]
    if fout > 0:
        n = min(len(y), int(fout * SR))
        y[-n:] *= np.linspace(1, 0, n)[:, None]
    return y


def main() -> None:
    global FFMPEG
    FFMPEG = ffmpeg_exe()
    report = {}
    for name, p in MUSIC.items():
        x = decode(RAW / f'{name}.mp3')
        x = trim_end(trim_start(x, -60))
        x = gain_to(x, p['lufs'])
        y = seamless_loop(x, p['xfade'])
        encode(y, OUT / 'music' / f'{name}.mp3', 160)
        report[name] = dict(seconds=round(len(y) / SR, 2), lufs=round(loudness(y), 1))
    for name, p in AMBIENCE.items():
        x = decode(RAW / f'{name}.mp3')
        x = gain_to(x, p['lufs'], -6)
        y = seamless_loop(x, p['xfade'])
        encode(y, OUT / 'sfx' / f'{name}.mp3', 128)
        report[name] = dict(seconds=round(len(y) / SR, 2), lufs=round(loudness(y), 1))
    for name in SFX:
        x = decode(RAW / f'{name}.mp3')
        x = trim_end(trim_start(x))
        pk = np.max(np.abs(x)) + 1e-9
        x = x * (10 ** (-3 / 20) / pk)
        x = fade(x, 0.003, min(0.25, len(x) / SR / 4))
        encode(x, OUT / 'sfx' / f'{name}.mp3', 128)
        report[name] = dict(seconds=round(len(x) / SR, 2), lufs=round(loudness(x), 1))
    (ROOT / 'tools' / 'audio' / 'process_report.json').write_text(json.dumps(report, indent=1), encoding='utf-8')
    for k, v in report.items():
        print(f'{k:18s} {v["seconds"]:7.2f}s  {v["lufs"]:6.1f} LUFS')


if __name__ == '__main__':
    main()
