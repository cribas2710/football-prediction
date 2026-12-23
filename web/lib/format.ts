export const percent = (p: number) => `${Math.round(p * 100)}%`;
export const fairOdds = (p: number) => (p > 0.005 ? (1 / p).toFixed(2) : "–");
export const decimal = (n: number, digits = 1) => (Number.isNaN(n) ? "–" : n.toFixed(digits));
export const signed = (n: number, digits = 0) => Number.isNaN(n) ? "–" : `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(digits)}`;

/** Zona del servidor y del primer pintado; despues se usa la del visitante. */
export const DEFAULT_ZONE = "America/Tegucigalpa";
export const dayKey = (iso: string, zone: string) => new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(new Date(iso));
export const timeOf = (iso: string, zone: string) =>
  new Intl.DateTimeFormat("es", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
/** `key` es un dia AAAA-MM-DD, sin zona. */
export const dayName = (key: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es", { timeZone: "UTC", ...options }).format(new Date(`${key}T12:00:00Z`));
export const shiftDay = (key: string, days: number) =>
  new Date(Date.parse(`${key}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
