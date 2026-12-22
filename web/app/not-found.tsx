import Link from "next/link";
import { quietButtonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <section className="grid justify-items-start gap-4 bg-panel px-5 py-12 sm:px-10">
      <h1 className="text-3xl">No encontramos esta página</h1>
      <Link href="/partidos" className={quietButtonClass}>Ver partidos</Link>
    </section>
  );
}
