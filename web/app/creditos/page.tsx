import type { Metadata } from "next";
import { photoCredits } from "@/lib/player-data";

export const metadata: Metadata = { title: "Créditos de las fotos" };

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-2xl">Créditos de las fotos</h1>
      <p className="max-w-[70ch] text-sm text-soft">Fotos de Wikimedia Commons con licencia libre, recortadas para encuadrar la cara. Ni los jugadores ni los autores avalan esta web.</p>
      <ul className="card grid gap-x-8 p-4 text-sm sm:px-5 md:grid-cols-2">
        {photoCredits.map((c) => (
          <li key={c.id} className="flex min-w-0 flex-wrap gap-x-2 border-b border-white/[0.06] py-2.5">
            <a href={c.source} className="font-medium underline decoration-line underline-offset-4 hover:decoration-home">{c.name}</a>
            <span className="min-w-0 break-words text-soft">{c.author}</span>
            {c.license_url ? <a href={c.license_url} className="text-soft underline decoration-line underline-offset-4 hover:text-text">{c.license}</a> : <span className="text-soft">{c.license}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
