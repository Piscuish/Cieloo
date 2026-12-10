/**
 * Biblioteca compartida de personajes. Interfaz estable para todas las escenas:
 *   await characters.load(); characters.create('sergio'); characters.couple();
 * Los sprites se generan con tools/art/build_characters.py.
 */
import type { AssetLoader } from '../core/assets';
import { SpriteSheet, type SheetMeta } from '../core/engine/sprites';
import { Character, CoupleSprite, type CharacterKind } from './character';
import sergioPng from './assets/sergio.png';
import sergioMeta from './assets/sergio.json';
import cieloPng from './assets/cielo.png';
import cieloMeta from './assets/cielo.json';
import couplePng from './assets/couple.png';
import coupleMeta from './assets/couple.json';

export { Character, CoupleSprite };
export type { CharacterKind, Expression } from './character';

export const CHARACTER_ASSETS = [sergioPng, cieloPng, couplePng] as const;

export class CharacterLibrary {
  private sheets = new Map<string, SpriteSheet>();

  constructor(
    private assets: AssetLoader,
    private reducedMotion = false,
  ) {}

  async load(): Promise<void> {
    const pairs: Array<[string, string, SheetMeta]> = [
      ['sergio', sergioPng, sergioMeta as unknown as SheetMeta],
      ['cielo', cieloPng, cieloMeta as unknown as SheetMeta],
      ['couple', couplePng, coupleMeta as unknown as SheetMeta],
    ];
    await Promise.all(
      pairs.map(async ([k, url, meta]) => {
        if (this.sheets.has(k)) return;
        const img = await this.assets.load(url);
        this.sheets.set(k, new SpriteSheet(img, meta));
      }),
    );
  }

  sheet(kind: CharacterKind | 'couple'): SpriteSheet {
    const s = this.sheets.get(kind);
    if (!s) throw new Error(`Personaje no cargado: ${kind}`);
    return s;
  }

  create(kind: CharacterKind): Character {
    return new Character(kind, this.sheet(kind), this.reducedMotion);
  }

  couple(): CoupleSprite {
    return new CoupleSprite(this.sheet('couple'));
  }
}
