import type { Metadata } from "next";
import { Schedule } from "@/components/schedule";
import { getSeason } from "@/lib/data";

export const metadata: Metadata = { title: "Partidos" };

export default async function Page() {
  return <Schedule matches={await getSeason()} renderedAt={new Date().toISOString()} />;
}
