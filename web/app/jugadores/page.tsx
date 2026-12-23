import type { Metadata } from "next";
import { PlayerTable } from "@/components/player-table";
import { SimulatedBanner } from "@/components/ui";
import { getSeason } from "@/lib/data";
import { dayName } from "@/lib/format";
import { getPlayers, playersUpdated } from "@/lib/player-data";

export const metadata: Metadata = { title: "Jugadores" };

export default async function Page() {
  const players = getPlayers(await getSeason());
  return (
    <div className="grid grid-cols-1 justify-items-start gap-4 [&>section]:w-full">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="text-2xl">Jugadores</h1>
        <SimulatedBanner metrics={["playerXg"]}>xG y xA estimados (datos simulados)</SimulatedBanner>
      </div>
      <PlayerTable players={players} title={`Los ${players.length} máximos goleadores — Premier League`} updated={dayName(playersUpdated, { day: "numeric", month: "short" })} />
    </div>
  );
}
