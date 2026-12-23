import type { Metadata } from "next";
import { Soon } from "@/components/soon";

export const metadata: Metadata = { title: "Prueba gratis" };

export default function Page() {
  return <Soon title="7 días de prueba gratis" text="Mientras tanto, toda la web es gratis y no necesitas cuenta." />;
}
