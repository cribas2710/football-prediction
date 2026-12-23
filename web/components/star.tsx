"use client";
import { useFavourites, type FavouriteKind } from "@/lib/favourites";
import { StarIcon } from "./icons";

export function Star({ id, name, kind = "matches", className = "" }: { id: number; name: string; kind?: FavouriteKind; className?: string }) {
  const { ids, toggle } = useFavourites(kind);
  const on = ids.has(id);
  return (
    <button type="button" aria-pressed={on} aria-label={`Seguir ${name}`} title={on ? "Dejar de seguir" : "Seguir"}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(id); }}
      className={`relative z-10 grid size-9 shrink-0 place-items-center rounded-lg transition-colors hover:bg-raised ${on ? "text-star" : "text-dim hover:text-text"} ${className}`}>
      <StarIcon on={on} />
    </button>
  );
}
