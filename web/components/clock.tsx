"use client";
import { useSyncExternalStore } from "react";
import { DEFAULT_ZONE, dayKey, dayName, timeOf } from "@/lib/format";

const never = () => () => {};

/** El servidor no conoce la zona del visitante: empieza con la de Honduras y luego se corrige. */
export const useZone = () =>
  useSyncExternalStore(never, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => DEFAULT_ZONE);

export function Kickoff({ iso, precise = true }: { iso: string; precise?: boolean }) {
  const zone = useZone();
  const day = dayName(dayKey(iso, zone), { weekday: "short", day: "numeric", month: "short" });
  return <time dateTime={iso}>{precise ? `${day}, ${timeOf(iso, zone)}` : day}</time>;
}
