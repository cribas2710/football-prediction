import type { Metadata } from "next";
import { PlayerCards } from "@/components/player-cards";
import { SimulatedBanner } from "@/components/ui";
import { getSeason } from "@/lib/data";
import { dayName } from "@/lib/format";
import { getPlayers, playersUpdated } from "@/lib/player-data";

export const metadata: Metadata = { title: "Jugadores" };

export default async function Page() {
  const players = getPlayers(await getSeason());
  return (
    <div className="grid grid-cols-1 justify-items-start gap-4 [&>section]:w-full">
      <div>
        <h1 className="text-2xl">Jugadores</h1>
        <p className="mt-1 text-sm text-soft">Los {players.length} máximos goleadores de la Premier League • Datos al {dayName(playersUpdated, { day: "numeric", month: "short" })}</p>
      </div>
      <SimulatedBanner metrics={["playerXg"]}>xG y xA estimados (datos simulados)</SimulatedBanner>
      <PlayerCards players={players} />
    </div>
  );
}
