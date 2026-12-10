/**
 * Servicio de audio compartido (interfaz estable para todas las escenas).
 *
 * - Nada suena hasta la primera interacción (unlock()).
 * - Música y ambiente con fundidos cruzados; pedir la misma pista no la reinicia.
 * - Silenciar se recuerda localmente (preferencia de interfaz, no datos personales).
 * - Si un archivo falta o el navegador no tiene WebAudio, falla en silencio.
 */
import type { AmbienceCue, MusicCue, SfxCue } from '../config';
import type { Cue } from '../config/audio';

export interface AudioService {
  readonly unlocked: boolean;
  readonly muted: boolean;
  unlock(): Promise<void>;
  setMuted(muted: boolean): void;
  music(cue: MusicCue | null, opts?: { fade?: number; volume?: number }): void;
  ambience(cue: AmbienceCue | null, opts?: { fade?: number; volume?: number }): void;
  sfx(cue: SfxCue, opts?: { volume?: number; rate?: number; delay?: number }): void;
  /** Baja temporalmente la música (p. ej. en la pregunta). 1 = normal. */
  duck(level: number, fade?: number): void;
  preload(cues: { music?: MusicCue[]; ambience?: AmbienceCue[]; sfx?: SfxCue[] }): Promise<void>;
  /** Pista musical actual (para pruebas y depuración). */
  readonly currentMusic: MusicCue | null;
  onChange(fn: () => void): () => void;
}

interface Channel {
  name: string;
  src: AudioBufferSourceNode;
  gain: GainNode;
}

const MUTE_KEY = 'para-cielo:silencio';

export class WebAudioService implements AudioService {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private buffers = new Map<string, Promise<AudioBuffer | null>>();
  private musicCh: Channel | null = null;
  private ambCh: Channel | null = null;
  private _muted = false;
  private _unlocked = false;
  private wantedMusic: MusicCue | null = null;
  private wantedAmb: AmbienceCue | null = null;
  private subs = new Set<() => void>();

  constructor(
    private cfg: {
      music: Record<MusicCue, Cue>;
      ambience: Record<AmbienceCue, Cue>;
      sfx: Record<SfxCue, Cue>;
      master: number;
      musicFade: number;
    },
  ) {
    try {
      this._muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this._muted = false;
    }
  }

  get unlocked(): boolean {
    return this._unlocked;
  }
  get muted(): boolean {
    return this._muted;
  }
  get currentMusic(): MusicCue | null {
    return this.wantedMusic;
  }

  onChange(fn: () => void): () => void {
    this.subs.add(fn);
    return () => this.subs.delete(fn);
  }

  private emit(): void {
    for (const fn of [...this.subs]) fn();
  }

  async unlock(): Promise<void> {
    if (this._unlocked) return;
    const AC: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this._muted ? 0 : this.cfg.master;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.connect(this.master);
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      this._unlocked = true;
      document.addEventListener('visibilitychange', this.onVisibility);
      // aplicar lo que se pidió antes del desbloqueo
      const m = this.wantedMusic;
      const a = this.wantedAmb;
      this.wantedMusic = null;
      this.wantedAmb = null;
      if (m) this.music(m);
      if (a) this.ambience(a);
      this.emit();
    } catch (err) {
      console.warn('[audio] no disponible', err);
    }
  }

  private onVisibility = () => {
    if (!this.ctx) return;
    if (document.hidden) void this.ctx.suspend();
    else void this.ctx.resume();
  };

  setMuted(muted: boolean): void {
    this._muted = muted;
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      /* almacenamiento no disponible */
    }
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(muted ? 0 : this.cfg.master, now, 0.08);
    }
    this.emit();
  }

  private buffer(url: string): Promise<AudioBuffer | null> {
    let p = this.buffers.get(url);
    if (!p) {
      p = (async () => {
        if (!this.ctx) return null;
        try {
          const res = await fetch(url);
          if (!res.ok) throw new Error(String(res.status));
          const data = await res.arrayBuffer();
          return await this.ctx.decodeAudioData(data);
        } catch (err) {
          console.warn('[audio] no se pudo cargar', url, err);
          return null;
        }
      })();
      this.buffers.set(url, p);
    }
    return p;
  }

  async preload(cues: { music?: MusicCue[]; ambience?: AmbienceCue[]; sfx?: SfxCue[] }): Promise<void> {
    if (!this.ctx) return;
    const urls = [
      ...(cues.music ?? []).map((c) => this.cfg.music[c].url),
      ...(cues.ambience ?? []).map((c) => this.cfg.ambience[c].url),
      ...(cues.sfx ?? []).map((c) => this.cfg.sfx[c].url),
    ];
    await Promise.all(urls.map((u) => this.buffer(u)));
  }

  music(cue: MusicCue | null, opts: { fade?: number; volume?: number } = {}): void {
    if (cue === this.wantedMusic && cue !== null) return;
    this.wantedMusic = cue;
    this.emit();
    if (!this.ctx || !this.musicBus) return;
    const fade = opts.fade ?? this.cfg.musicFade;
    this.musicCh = this.swap(this.musicCh, cue ? { name: cue, cue: this.cfg.music[cue] } : null, this.musicBus, fade, opts.volume, () => this.wantedMusic === cue);
  }

  ambience(cue: AmbienceCue | null, opts: { fade?: number; volume?: number } = {}): void {
    if (cue === this.wantedAmb && cue !== null) return;
    this.wantedAmb = cue;
    if (!this.ctx || !this.master) return;
    const fade = opts.fade ?? 2;
    this.ambCh = this.swap(this.ambCh, cue ? { name: cue, cue: this.cfg.ambience[cue] } : null, this.master, fade, opts.volume, () => this.wantedAmb === cue);
  }

  /** Funde la pista actual y arranca la nueva cuando su búfer esté listo. */
  private swap(
    current: Channel | null,
    next: { name: string; cue: Cue } | null,
    bus: AudioNode,
    fade: number,
    volume: number | undefined,
    stillWanted: () => boolean,
  ): Channel | null {
    const ctx = this.ctx!;
    if (current) {
      const now = ctx.currentTime;
      current.gain.gain.cancelScheduledValues(now);
      current.gain.gain.setValueAtTime(current.gain.gain.value, now);
      current.gain.gain.linearRampToValueAtTime(0, now + Math.max(0.05, fade));
      const src = current.src;
      setTimeout(() => {
        try {
          src.stop();
        } catch {
          /* ya detenido */
        }
      }, (fade + 0.2) * 1000);
    }
    if (!next) return null;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(bus);
    const src = ctx.createBufferSource();
    const ch: Channel = { name: next.name, src, gain };
    const target = volume ?? next.cue.volume;
    void this.buffer(next.cue.url).then((buf) => {
      if (!buf || !stillWanted()) {
        gain.disconnect();
        return;
      }
      src.buffer = buf;
      src.loop = next.cue.loop ?? false;
      if (next.cue.loopStart) src.loopStart = next.cue.loopStart;
      src.connect(gain);
      const now = ctx.currentTime;
      src.start(now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(target, now + Math.max(0.05, fade));
    });
    return ch;
  }

  sfx(cue: SfxCue, opts: { volume?: number; rate?: number; delay?: number } = {}): void {
    if (!this.ctx || !this.master) return;
    const c = this.cfg.sfx[cue];
    const ctx = this.ctx;
    const master = this.master;
    void this.buffer(c.url).then((buf) => {
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = opts.rate ?? 1;
      const g = ctx.createGain();
      g.gain.value = (opts.volume ?? 1) * c.volume;
      src.connect(g).connect(master);
      src.start(ctx.currentTime + (opts.delay ?? 0));
      src.onended = () => g.disconnect();
    });
  }

  duck(level: number, fade = 1.2): void {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, now);
    this.musicBus.gain.linearRampToValueAtTime(Math.max(0, level), now + Math.max(0.05, fade));
  }
}

/** Implementación silenciosa para pruebas o navegadores sin audio. */
export class SilentAudioService implements AudioService {
  unlocked = false;
  muted = false;
  currentMusic: MusicCue | null = null;
  log: string[] = [];
  async unlock(): Promise<void> {
    this.unlocked = true;
  }
  setMuted(m: boolean): void {
    this.muted = m;
  }
  music(cue: MusicCue | null): void {
    this.currentMusic = cue;
    this.log.push(`music:${cue}`);
  }
  ambience(cue: AmbienceCue | null): void {
    this.log.push(`ambience:${cue}`);
  }
  sfx(cue: SfxCue): void {
    this.log.push(`sfx:${cue}`);
  }
  duck(level: number): void {
    this.log.push(`duck:${level}`);
  }
  async preload(): Promise<void> {}
  onChange(): () => void {
    return () => {};
  }
}
