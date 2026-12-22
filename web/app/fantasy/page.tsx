import type { Metadata } from "next";
import { Soon } from "@/components/soon";

export const metadata: Metadata = { title: "Fantasy" };

export default function Page() {
  return <Soon title="Fantasy" text="Arma tu equipo y compite con tus amigos en agosto de 2027." />;
}
