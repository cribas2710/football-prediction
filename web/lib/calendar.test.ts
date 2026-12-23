import assert from "node:assert/strict";
import { test } from "node:test";
import { calendar } from "./calendar.ts";

const game = (id: number, matchday: number, kickoff_at: string) => ({ id, matchday, kickoff_at });

test("empieza en el proximo dia y jornada con partidos", () => {
  const list = [game(1, 16, "2026-12-20T15:00:00Z"), game(2, 17, "2026-12-26T12:30:00Z"), game(3, 17, "2026-12-27T14:00:00Z"), game(4, 18, "2026-12-30T19:30:00Z")];
  const c = calendar(list, "2026-12-22", "UTC");
  assert.deepEqual([c.nextDay, c.nextRound, c.days.length, c.rounds], ["2026-12-26", 17, 4, [16, 17, 18]]);
  assert.deepEqual(c.byRound.get(17)!.map((m) => m.id), [2, 3]);
});

test("el dia depende de la zona del visitante y al acabar la temporada queda el ultimo", () => {
  const c = calendar([game(1, 38, "2027-05-24T02:00:00Z")], "2027-06-01", "America/Tegucigalpa");
  assert.deepEqual([c.nextDay, c.nextRound], ["2027-05-23", 38]);
});
