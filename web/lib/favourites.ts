"use client";
import { useCallback, useMemo, useSyncExternalStore } from "react";

export type FavouriteKind = "matches" | "players";

const key = (kind: FavouriteKind) => `fp:${kind}`;
const EVENT = "fp:favourites";

const read = (kind: FavouriteKind) => {
  try { return localStorage.getItem(key(kind)) ?? "[]"; } catch { return "[]"; }
};
const subscribe = (update: () => void) => {
  window.addEventListener(EVENT, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(EVENT, update);
    window.removeEventListener("storage", update);
  };
};
const parse = (text: string): number[] => {
  try {
    const list: unknown = JSON.parse(text);
    return Array.isArray(list) ? list.filter((n): n is number => typeof n === "number") : [];
  } catch { return []; }
};

/**
 * Lo que sigue cada visitante, guardado en su navegador y compartido por todas las paginas.
 * Para pasarlo a Supabase basta con cambiar `read` y `toggle`.
 */
export function useFavourites(kind: FavouriteKind) {
  const text = useSyncExternalStore(subscribe, () => read(kind), () => "[]");
  const ids = useMemo(() => new Set(parse(text)), [text]);
  const toggle = useCallback((id: number) => {
    const next = new Set(parse(read(kind)));
    if (!next.delete(id)) next.add(id);
    try { localStorage.setItem(key(kind), JSON.stringify([...next])); } catch { return; }
    window.dispatchEvent(new Event(EVENT));
  }, [kind]);
  return { ids, toggle };
}
