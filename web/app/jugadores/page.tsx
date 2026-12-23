import type { Metadata } from "next";
import { PlayerTable } from "@/components/player-table";
import { getSeason } from "@/lib/data";
import { dayName } from "@/lib/format";
import { getPlayers, playersUpdated } from "@/lib/player-data";

export const metadata: Metadata = { title: "Jugadores" };

export default async function Page() {
  const players = getPlayers(await getSeason());
  return (
    <>
      <h1 className="sr-only">Jugadores</h1>
      <PlayerTable players={players} title={`Los ${players.length} máximos goleadores — Premier League`} updated={dayName(playersUpdated, { day: "numeric", month: "short" })} />
    </>
  );
}
