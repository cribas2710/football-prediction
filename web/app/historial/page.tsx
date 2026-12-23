import type { Metadata } from "next";
import { History } from "@/components/history";
import { getLiveHistory, getSeason } from "@/lib/data";

export const metadata: Metadata = { title: "Historial" };

export default async function Page() {
  const [live, season] = await Promise.all([getLiveHistory(), getSeason()]);
  return <History live={live} replay={season} />;
}
