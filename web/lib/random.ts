export type Random = () => number;

/** Generador con semilla: el mismo texto da siempre los mismos numeros. */
export function seeded(seed: string): Random {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const normal = (random: Random) => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

export function poisson(mean: number, random: Random) {
  const limit = Math.exp(-mean);
  let count = 0;
  for (let p = random(); p > limit; p *= random()) count++;
  return count;
}

/** Elige un elemento segun su peso. */
export function pick<T>(items: T[], weight: (item: T) => number, random: Random): T {
  let target = random() * items.reduce((s, i) => s + weight(i), 0);
  for (const item of items) if ((target -= weight(item)) < 0) return item;
  return items[items.length - 1];
}

export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
export const round = (n: number, digits = 1) => Number(n.toFixed(digits));
