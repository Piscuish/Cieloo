"""
Audio de la escena final 07-columpio (archivos locales; no llama a ninguna API).

- m6-columpio: música instrumental (ElevenLabs Music) → normalizada y en bucle sin costura.
- amanecer-columpio: ambiente de amanecer (pájaros, brisa, hojas, agua; 30 s en bucle nativo)
  mezclado con el crujido suave de la cuerda del columpio (12 s en bucle nativo) en una sola
  pista de 60 s. El crujido se funde consigo mismo en el punto de reinicio.
Uso: python tools/audio/process_columpio.py
"""
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import process_audio as pa  # noqa: E402

RAW = pa.RAW
OUT = pa.OUT
SR = pa.SR


def main() -> None:
    pa.FFMPEG = pa.ffmpeg_exe()
    rep = {}
    x = pa.decode(RAW / 'm6-columpio.mp3')
    x = pa.trim_end(pa.trim_start(x, -60))
    x = pa.gain_to(x, -20)
    y = pa.seamless_loop(x, 6.0)
    pa.encode(y, OUT / 'music' / 'm6-columpio.mp3', 160)
    rep['m6-columpio'] = dict(seconds=round(len(y) / SR, 2), lufs=round(pa.loudness(y), 1))

    amb = pa.decode(RAW / 'amanecer-ambiente.mp3')
    creak = pa.decode(RAW / 'columpio-cuerda.mp3')
    amb = pa.seamless_loop(amb, 1.0)
    total = len(amb) * 2
    a2 = np.concatenate([amb, amb])
    reps = int(np.ceil((total + 3 * SR) / len(creak))) + 1
    c2 = np.concatenate([creak] * reps)[: total + int(2.0 * SR)]
    c2 = pa.seamless_loop(c2, 2.0)[:total]
    a2 = pa.gain_to(a2, -28, -8)
    c2 = pa.gain_to(c2, -36, -14)
    mix = a2 + c2
    mix = pa.gain_to(mix, -27, -6)
    pa.encode(mix, OUT / 'sfx' / 'amanecer-columpio.mp3', 128)
    rep['amanecer-columpio'] = dict(seconds=round(len(mix) / SR, 2), lufs=round(pa.loudness(mix), 1))
    # costura: diferencia de nivel entre el final y el principio (debe ser mínima)
    for name, sig in (('m6-columpio', y), ('amanecer-columpio', mix)):
        n = int(0.05 * SR)
        rep[name]['seam_rms_db'] = round(float(20 * np.log10(np.sqrt(np.mean((sig[-n:] - sig[:n]) ** 2)) + 1e-9)), 1)
    print(json.dumps(rep, indent=1))


if __name__ == '__main__':
    main()
