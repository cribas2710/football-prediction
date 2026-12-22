import type { Metadata } from "next";
import { Soon } from "@/components/soon";

export const metadata: Metadata = { title: "Jugadores" };

export default function Page() {
  return <Soon title="Jugadores" text="Líderes, comparaciones y fichas de cada jugador." />;
}
