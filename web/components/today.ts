"use client";
import { useSyncExternalStore } from "react";
import { dayKey } from "@/lib/format";

const everyMinute = (update: () => void) => {
  const timer = setInterval(update, 60000);
  return () => clearInterval(timer);
};

/** Dia actual en la zona del visitante, aunque la pagina se generara antes. */
export function useToday(zone: string, renderedAt: string) {
  return useSyncExternalStore(
    everyMinute,
    () => dayKey(new Date().toISOString(), zone),
    () => dayKey(renderedAt, zone),
  );
}
