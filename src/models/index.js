import shield from './shield.js';
import ironman from './ironman.js';
import spiderman from './spiderman.js';
import batons from './batons.js';

export const MODELS = [shield, ironman, spiderman, batons];

/** build a model once and cache it — the point sampling is the expensive part */
const cache = new Map();

export function getModel(index) {
  const def = MODELS[((index % MODELS.length) + MODELS.length) % MODELS.length];
  if (!cache.has(def.id)) cache.set(def.id, { ...def, parts: def.build() });
  return cache.get(def.id);
}
