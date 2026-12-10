import { describe, expect, it } from 'vitest';
import { DisposableBag } from './disposables';
import { TypedEmitter } from './events';
import { nextScene } from './flow';
import { computeLogical } from './pixel-view';
import { StoryStore } from './store';
import { SCENE_IDS, type StoryState } from './types';
import { registry } from '../scenes';

const st = (p: Partial<StoryState> = {}): StoryState => ({ route: null, giftsOpened: [], visited: [], ...p });

describe('máquina de estados', () => {
  it('ruta afirmativa recorre las siete escenas y termina en el columpio', () => {
    const order = [];
    let id: (typeof SCENE_IDS)[number] | null = '01-bienvenida';
    while (id) {
      order.push(id);
      id = nextScene(id, st({ route: 'afirmativa' }));
    }
    expect(order).toEqual([...SCENE_IDS]);
  });
  it('«Prefiero hablarlo contigo» vuelve al inicio (sin celebración ni final de pareja)', () => {
    expect(nextScene('04-pregunta', st({ route: 'hablar' }))).toBe('01-bienvenida');
    expect(nextScene('06-regalos', st({ route: 'hablar' }))).toBeNull();
    expect(nextScene('07-columpio', st({ route: 'hablar' }))).toBeNull();
    expect(nextScene('07-columpio', st({ route: 'afirmativa' }))).toBeNull();
  });
  it('sin respuesta explícita no se sale de 04', () => {
    expect(nextScene('04-pregunta', st())).toBeNull();
  });
});

describe('estado', () => {
  it('guarda ruta y regalos sin duplicados y se reinicia', () => {
    const s = new StoryStore();
    s.setRoute('afirmativa');
    s.markGift('carta');
    s.markGift('carta');
    expect(s.get()).toMatchObject({ route: 'afirmativa', giftsOpened: ['carta'] });
    s.reset();
    expect(s.get().route).toBeNull();
  });
});

describe('utilidades', () => {
  it('eventos tipados y limpieza', () => {
    const e = new TypedEmitter<{ a: number }>();
    let v = 0;
    const off = e.on('a', (n) => (v = n));
    e.emit('a', 3);
    off();
    e.emit('a', 5);
    expect(v).toBe(3);
    const bag = new DisposableBag();
    let n = 0;
    bag.add(() => n++);
    bag.add(() => n++);
    bag.dispose();
    expect(n).toBe(2);
    expect(bag.size).toBe(0);
  });
  it('resolución lógica en los tamaños de prueba', () => {
    expect(computeLogical(360, 640)).toEqual({ w: 180, h: 320, scale: 2 });
    expect(computeLogical(390, 844)).toEqual({ w: 195, h: 422, scale: 2 });
    expect(computeLogical(768, 1024)).toEqual({ w: 256, h: 342, scale: 3 });
    expect(computeLogical(1920, 1080).scale).toBe(3);
  });
  it('registro: cada escena declara su id y no hay escenas sin registrar', () => {
    for (const id of SCENE_IDS) expect(registry[id].id).toBe(id);
  });
});
