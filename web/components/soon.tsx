import Link from "next/link";
import { quietButtonClass } from "./ui";

export const Soon = ({ title, text }: { title: string; text: string }) => (
  <section className="grid justify-items-start gap-4 bg-panel px-5 py-12 sm:px-10 sm:py-20">
    <h1 className="text-4xl sm:text-5xl">{title}</h1>
    <p className="max-w-[50ch] text-lg text-soft">Estamos preparando esta sección. {text}</p>
    <Link href="/partidos" className={quietButtonClass}>Ver partidos</Link>
  </section>
);
