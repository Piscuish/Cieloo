/**
 * Previsualización de escenas SOLO EN DESARROLLO (import dinámico bajo import.meta.env.DEV;
 * no se incluye en el build de producción).
 *
 *   ?scene=06-regalos&route=hablar&gifts=flores,carta
 *
 * Muestra además un panel plegable para saltar entre escenas con estado simulado.
 */
import type { Orchestrator } from './orchestrator';
import { GIFT_IDS, SCENE_IDS, type GiftId, type Route, type SceneDefinition, type SceneId, type StoryState } from './types';

export async function devStart(o: Orchestrator, registry: Record<SceneId, SceneDefinition>): Promise<boolean> {
  const q = new URLSearchParams(location.search);
  mountPanel(o, registry, q.has('nopanel'));
  const scene = q.get('scene') as SceneId | null;
  if (!scene || !SCENE_IDS.includes(scene)) return false;
  const route = (q.get('route') as Route) ?? null;
  const gifts = (q.get('gifts') ?? '').split(',').filter((g): g is GiftId => (GIFT_IDS as readonly string[]).includes(g));
  const state: { -readonly [K in keyof StoryState]?: StoryState[K] } = { ...registry[scene].devState };
  if (route === 'afirmativa' || route === 'hablar') state.route = route;
  if (gifts.length) state.giftsOpened = gifts;
  await o.start(scene, state);
  return true;
}

function mountPanel(o: Orchestrator, registry: Record<SceneId, SceneDefinition>, hidden: boolean): void {
  if (hidden) return;
  const d = document.createElement('details');
  d.style.cssText =
    'position:fixed;left:6px;bottom:6px;z-index:99;font:12px monospace;color:#cfe;background:#0a1430ee;padding:4px 8px;max-width:220px';
  d.innerHTML = '<summary>dev · escenas</summary>';
  for (const id of SCENE_IDS) {
    for (const route of id >= '05' ? (['afirmativa', 'hablar'] as const) : ([null] as const)) {
      if (route === 'hablar' && id > '06-regalos') continue;
      const a = document.createElement('a');
      a.href = `?scene=${id}${route ? `&route=${route}` : ''}`;
      a.textContent = `${id}${route ? ` (${route})` : ''}`;
      a.style.cssText = 'display:block;color:#9ee;padding:2px 0';
      a.addEventListener('click', (e) => {
        e.preventDefault();
        history.replaceState(null, '', a.href);
        void o.start(id, { ...registry[id].devState, ...(route ? { route } : {}) });
      });
      d.append(a);
    }
  }
  document.body.append(d);
}
