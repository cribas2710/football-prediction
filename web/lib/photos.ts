/** `focus`: centro de la cara (x, y) y su alto, en partes de la foto. `ratio`: ancho entre alto. */
export type Photo = { src: string; ratio: number; focus: [x: number, y: number, face: number] };
/** `face`: parte del alto del marco que ocupa la cara. `x`, `y`: donde queda su centro. */
export type Frame = { width: number; height: number; face: number; x: number; y: number };

/** Tamaño y posicion de la foto dentro del marco. Solo recorta: nunca la deforma ni deja huecos. */
export function crop({ ratio, focus: [x, y, face] }: Photo, frame: Frame) {
  const height = Math.max((frame.face * frame.height) / face, frame.height, frame.width / ratio);
  const width = height * ratio;
  const fit = (start: number, box: number, size: number) => Math.min(0, Math.max(box - size, start));
  return {
    width, height,
    left: fit(frame.x * frame.width - x * width, frame.width, width),
    top: fit(frame.y * frame.height - y * height, frame.height, height),
  };
}
