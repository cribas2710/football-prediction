import type { Matrix } from "./types.ts";

export type Market = { name: string; trial?: boolean; items: { name: string; p: number }[] };

const total = (m: Matrix, when: (home: number, away: number) => boolean) =>
  m.reduce((sum, row, h) => sum + row.reduce((s, p, a) => s + (when(h, a) ? p : 0), 0), 0);

export function topScores(m: Matrix, count: number) {
  return m
    .flatMap((row, home) => row.map((p, away) => ({ home, away, p })))
    .sort((a, b) => b.p - a.p)
    .slice(0, count);
}

/** Todo sale de la misma matriz, asi que ningun mercado contradice a otro. */
export function markets(m: Matrix, home: string, away: string): Market[] {
  const h = total(m, (x, y) => x > y);
  const d = total(m, (x, y) => x === y);
  const a = total(m, (x, y) => x < y);
  const btts = total(m, (x, y) => x > 0 && y > 0);
  const lines = (name: string, goals: (x: number, y: number) => number, limits: number[]): Market => ({
    name,
    trial: true,
    items: limits.flatMap((line) => {
      const over = total(m, (x, y) => goals(x, y) > line);
      return [{ name: `Más de ${line}`, p: over }, { name: `Menos de ${line}`, p: 1 - over }];
    }),
  });
  return [
    { name: "Resultado", items: [{ name: home, p: h }, { name: "Empate", p: d }, { name: away, p: a }] },
    {
      name: "Doble oportunidad",
      items: [{ name: `${home} o empate`, p: h + d }, { name: `${away} o empate`, p: a + d }, { name: "Gana cualquiera", p: h + a }],
    },
    { name: "Empate no válido", items: [{ name: home, p: h / (h + a) }, { name: away, p: a / (h + a) }] },
    lines("Total de goles", (x, y) => x + y, [0.5, 1.5, 2.5, 3.5, 4.5]),
    { name: "Ambos marcan", trial: true, items: [{ name: "Sí", p: btts }, { name: "No", p: 1 - btts }] },
    lines(`Goles de ${home}`, (x) => x, [0.5, 1.5, 2.5]),
    lines(`Goles de ${away}`, (_, y) => y, [0.5, 1.5, 2.5]),
    {
      name: "Portería a cero",
      trial: true,
      items: [{ name: home, p: total(m, (_, y) => y === 0) }, { name: away, p: total(m, (x) => x === 0) }],
    },
    { name: "Marcador exacto", trial: true, items: topScores(m, 8).map((s) => ({ name: `${s.home}-${s.away}`, p: s.p })) },
  ];
}

/** Juega el partido `times` veces y cuenta cada marcador. */
export function simulate(m: Matrix, times: number, random: () => number = Math.random): number[][] {
  const cells = m.flatMap((row, h) => row.map((p, a) => ({ h, a, p })));
  let sum = 0;
  const cumulative = cells.map((c) => (sum += c.p));
  const counts = m.map((row) => row.map(() => 0));
  for (let i = 0; i < times; i++) {
    const target = random() * sum;
    let low = 0;
    let high = cells.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (cumulative[middle] > target) high = middle;
      else low = middle + 1;
    }
    counts[cells[low].h][cells[low].a]++;
  }
  return counts;
}
