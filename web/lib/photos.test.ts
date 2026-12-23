import assert from "node:assert/strict";
import { test } from "node:test";
import { crop, photoSrc } from "./photos.ts";

const photo = { src: "", ratio: 0.5, focus: [0.5, 0.25, 0.2] as [number, number, number] };

test("la cara ocupa la parte pedida del marco y queda centrada", () => {
  const c = crop(photo, { width: 100, height: 100, face: 0.6, x: 0.5, y: 0.5 });
  assert.equal(Math.round(c.height * 0.2), 60);
  assert.equal(Math.round(c.left + 0.5 * c.width), 50);
  assert.equal(Math.round(c.top + 0.25 * c.height), 50);
});

test("otra foto del mismo jugador tiene otra direccion", () => {
  assert.equal(photoSrc(1, "a.jpg"), photoSrc(1, "a.jpg"));
  assert.notEqual(photoSrc(1, "a.jpg"), photoSrc(1, "b.jpg"));
});

test("la foto cubre siempre todo el marco, aunque la cara este en un borde", () => {
  for (const focus of [[0.02, 0.02, 0.1], [0.98, 0.98, 0.9], [0.5, 0.1, 0.8]] as [number, number, number][]) {
    const c = crop({ ...photo, focus }, { width: 200, height: 120, face: 0.6, x: 0.5, y: 0.5 });
    assert.ok(c.left <= 0 && c.top <= 0 && c.left + c.width >= 199.99 && c.top + c.height >= 119.99);
  }
});
