import Image from "next/image";
import { crop, type Frame, type Photo as Data } from "@/lib/photos";

/** Foto con licencia libre, encuadrada en la cara. El contenedor debe recortar (`overflow-hidden`). */
export function Photo({ photo, frame, alt = "", eager = false }: { photo: Data; frame: Frame; alt?: string; eager?: boolean }) {
  const { width, height, left, top } = crop(photo, frame);
  return <Image src={photo.src} alt={alt} width={Math.ceil(width)} height={Math.ceil(height)} loading={eager ? "eager" : "lazy"} className="absolute max-w-none" style={{ width, height, left, top }} />;
}
