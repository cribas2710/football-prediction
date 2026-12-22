"use client";
import { buttonClass } from "@/components/ui";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="grid justify-items-start gap-4 bg-panel px-5 py-12 sm:px-10">
      <h1 className="text-3xl">No se pudieron cargar los datos</h1>
      <button type="button" onClick={reset} className={buttonClass}>Volver a intentar</button>
    </section>
  );
}
