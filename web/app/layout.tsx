import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { Header, type Entry } from "@/components/header";
import { getSeason, teamsOf } from "@/lib/data";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Proyecto FP", template: "%s | Proyecto FP" },
  description: "Probabilidades y estadísticas de la Premier League.",
};
export const viewport: Viewport = { themeColor: "#060913" };

export default async function Layout({ children }: { children: ReactNode }) {
  const season = await getSeason();
  const entries: Entry[] = [
    ...teamsOf(season).map((t) => ({ href: `/equipos/${t.id}`, label: t.name, teams: [t] })),
    ...season.filter((m) => m.status !== "finished")
      .map((m) => ({ href: `/partidos/${m.id}`, label: `${m.home.name} ${m.away.name}`, teams: [m.home, m.away],
        match: { id: m.id, at: m.kickoff_at, precise: m.kickoff_precision === "time" } })),
  ];
  return (
    <html lang="es" className={inter.variable}>
      <body className="flex min-h-dvh flex-col">
        <Header entries={entries} />
        <main className="mx-auto w-full max-w-[1560px] flex-1 px-4 py-5 sm:px-6">{children}</main>
        <footer className="mx-auto flex w-full max-w-[1560px] flex-wrap justify-between gap-x-8 gap-y-2 px-4 py-6 text-[13px] text-soft sm:px-6">
          <p>Football data provided by the Football-Data.org API • Equipos y alineaciones: <a href="https://pitchapi.dev" className="underline decoration-line underline-offset-4 hover:text-text">PitchAPI</a> • Jugadores: <a href="https://github.com/olbauday/FPL-Core-Insights" className="underline decoration-line underline-offset-4 hover:text-text">FPL-Core-Insights</a> • <Link href="/creditos" className="underline decoration-line underline-offset-4 hover:text-text">Créditos</Link></p>
          <p>Solo análisis, no aceptamos apuestas. +18</p>
        </footer>
      </body>
    </html>
  );
}
