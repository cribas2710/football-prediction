import { existsSync, readdirSync } from "node:fs";
import type { NextConfig } from "next";

// Logos que ya estan en public/logos/leagues. Sin archivo se dibuja una insignia propia.
const folder = "public/logos/leagues";
const logos = existsSync(folder) ? readdirSync(folder).filter((f) => /\.(svg|png|webp)$/.test(f)) : [];

const config: NextConfig = {
  env: { LEAGUE_LOGOS: logos.join(",") },
  // Permite `?v=` en las fotos de jugador.
  images: { localPatterns: [{ pathname: "/players/**" }, { pathname: "/logos/**", search: "" }] },
};
export default config;
