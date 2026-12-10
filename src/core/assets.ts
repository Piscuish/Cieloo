/** Cargador de imágenes con caché y precarga. Los recursos son siempre locales. */
export class AssetLoader {
  private cache = new Map<string, Promise<HTMLImageElement>>();
  private done = new Map<string, HTMLImageElement>();

  load(url: string): Promise<HTMLImageElement> {
    let p = this.cache.get(url);
    if (!p) {
      p = new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          this.done.set(url, img);
          resolve(img);
        };
        img.onerror = () => reject(new Error(`No se pudo cargar ${url}`));
        img.src = url;
      });
      this.cache.set(url, p);
    }
    return p;
  }

  /** Imagen ya cargada (lanza si no se precargó). */
  get(url: string): HTMLImageElement {
    const img = this.done.get(url);
    if (!img) throw new Error(`Recurso no precargado: ${url}`);
    return img;
  }

  has(url: string): boolean {
    return this.done.has(url);
  }

  async preload(urls: readonly string[], onProgress?: (ratio: number) => void): Promise<void> {
    let n = 0;
    const total = urls.length || 1;
    await Promise.all(
      urls.map((u) =>
        this.load(u).then(() => {
          n++;
          onProgress?.(n / total);
        }),
      ),
    );
    onProgress?.(1);
  }
}
