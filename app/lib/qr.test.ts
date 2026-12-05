import { test } from "node:test";
import assert from "node:assert/strict";
import { qrMatrix, qrSvgPath } from "./qr";

test("qrMatrix ukuran versi & finder pattern valid", () => {
  const m1 = qrMatrix("https://gelarrasa.vercel.app");
  assert.equal(m1.length, 25); // 28 byte -> Versi 2 (25x25)
  // Sudut finder kiri-atas 7x7 harus gelap di tepi & tengah
  assert.equal(m1[0][0], true);
  assert.equal(m1[0][6], true);
  assert.equal(m1[3][3], true);
  assert.equal(m1[1][1], false);

  const svg = qrSvgPath("https://gelarrasa.vercel.app/lapangan?blok=50980");
  assert.equal(svg.viewBox, 33); // Versi 3 (29) + 2*2 margin
  assert.ok(svg.path.startsWith("M"));
});
