import type { Metadata } from "next";
import { PlayerTable } from "@/components/player-table";
import { getSeason } from "@/lib/data";
import { dayName } from "@/lib/format";
import { getPlayers, TOP_SCORERS } from "@/lib/player-data";

export const metadata: Metadata = { title: "Jugadores" };

export default async function Page() {
  const { players: all, through } = await getPlayers(await getSeason());
  const players = all.slice(0, TOP_SCORERS);
  return (
    <>
      <h1 className="sr-only">Jugadores</h1>
      <PlayerTable players={players} title={`Los ${players.length} máximos goleadores — Premier League`} updated={through ? dayName(through, { day: "numeric", month: "short" }) : undefined} />
    </>
  );
}
