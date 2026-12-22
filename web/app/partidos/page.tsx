import type { Metadata } from "next";
import { Schedule } from "@/components/schedule";
import { getSeason } from "@/lib/data";
import { leagueTable } from "@/lib/stats";

export const metadata: Metadata = { title: "Partidos" };

export default async function Page() {
  const season = await getSeason();
  const form = Object.fromEntries(leagueTable(season).map((r) => [r.team.id, r.form.slice(-5)]));
  return <Schedule matches={season} form={form} renderedAt={new Date().toISOString()} />;
}
