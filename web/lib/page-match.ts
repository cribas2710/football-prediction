import { notFound } from "next/navigation";
import { getMatch } from "./data";

export async function requireMatch(params: Promise<{ id: string }>) {
  const { id } = await params;
  const match = /^\d{1,12}$/.test(id) ? await getMatch(Number(id)) : null;
  return match ?? notFound();
}
