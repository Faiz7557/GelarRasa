/**
 * Encoder QR Code ISO/IEC 18004 murni (tanpa dependensi eksternal).
 * Mendukung Byte Mode, ECC Level L, Versi 1–5 (blok Reed-Solomon tunggal, kapasitas s.d. 106 byte).
 */

type VerSpec = { ver: number; size: number; dataCw: number; ecCw: number; align: number[] };

const SPECS: readonly VerSpec[] = [
  { ver: 1, size: 21, dataCw: 19, ecCw: 7, align: [] },
  { ver: 2, size: 25, dataCw: 34, ecCw: 10, align: [6, 18] },
  { ver: 3, size: 29, dataCw: 55, ecCw: 15, align: [6, 22] },
  { ver: 4, size: 33, dataCw: 80, ecCw: 20, align: [6, 26] },
  { ver: 5, size: 37, dataCw: 108, ecCw: 26, align: [6, 30] },
];

// Format info ECC Level L (01) + Mask 0 (000) setelah BCH(15,5) & XOR 0x5412 -> 0x77c4
const FORMAT_L_MASK0 = 0x77c4;

function gfMul(a: number, b: number): number {
  let p = 0;
  let x = a;
  let y = b;
  for (let i = 0; i < 8; i++) {
    if (y & 1) p ^= x;
    const hi = x & 0x80;
    x = (x << 1) & 0xff;
    if (hi) x ^= 0x1d;
    y >>= 1;
  }
  return p;
}

function rsGenerator(degree: number): number[] {
  let poly = [1];
  let root = 1;
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
    root = gfMul(root, 2);
  }
  return poly;
}

function rsEncode(data: number[], ecLen: number): number[] {
  const gen = rsGenerator(ecLen);
  const rem = new Array(ecLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    rem.shift();
    rem.push(0);
    for (let j = 0; j < ecLen; j++) {
      rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

export function qrMatrix(text: string): boolean[][] {
  const bytes = Array.from(new TextEncoder().encode(text));
  const spec = SPECS.find((s) => bytes.length + 2 <= s.dataCw);
  if (!spec) throw new Error("Teks QR melebihi batas kapasitas versi 5 (106 byte).");

  // Susun bit stream Byte Mode (0100) + panjang 8-bit + payload + terminator + pad 0xEC/0x11
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = spec.dataCw * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const dataCw: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    dataCw.push(v);
  }
  let padToggle = true;
  while (dataCw.length < spec.dataCw) {
    dataCw.push(padToggle ? 0xec : 0x11);
    padToggle = !padToggle;
  }

  const allCw = [...dataCw, ...rsEncode(dataCw, spec.ecCw)];
  const n = spec.size;
  const mat: boolean[][] = Array.from({ length: n }, () => new Array(n).fill(false));
  const isFunc: boolean[][] = Array.from({ length: n }, () => new Array(n).fill(false));

  const setFn = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    mat[r][c] = dark;
    isFunc[r][c] = true;
  };

  const finder = (r0: number, c0: number) => {
    for (let dy = -1; dy <= 7; dy++) {
      for (let dx = -1; dx <= 7; dx++) {
        const d = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
        setFn(r0 + dy, c0 + dx, d !== 2 && d !== 4);
      }
    }
  };
  finder(0, 0);
  finder(0, n - 7);
  finder(n - 7, 0);

  // Timing pattern
  for (let i = 8; i < n - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  // Alignment pattern (V2..V5)
  if (spec.align.length === 2) {
    const [a0, a1] = spec.align;
    for (const cy of [a0, a1]) {
      for (const cx of [a0, a1]) {
        if ((cy === a0 && cx === a0) || (cy === a0 && cx === a1) || (cy === a1 && cx === a0)) continue;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            setFn(cy + dy, cx + dx, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }
    }
  }

  // Dark module + reservasi format info
  setFn(n - 8, 8, true);
  for (let i = 0; i <= 8; i++) {
    if (!isFunc[8][i]) setFn(8, i, false);
    if (!isFunc[i][8]) setFn(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    setFn(8, n - 1 - i, false);
    setFn(n - 1 - i, 8, false);
  }

  // Tempatkan bit data zig-zag 2 kolom dari kanan ke kiri + Mask 0 ((r + c) % 2 === 0)
  const cwBits: number[] = [];
  for (const cw of allCw) pushBits.call(null, cw, 8);
  // bangun ulang cwBits tanpa menyentuh bits lama
  cwBits.length = 0;
  for (const cw of allCw) {
    for (let b = 7; b >= 0; b--) cwBits.push((cw >> b) & 1);
  }

  let bi = 0;
  let upward = true;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < n; v++) {
      const r = upward ? n - 1 - v : v;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (!isFunc[r][c]) {
          const bit = bi < cwBits.length ? cwBits[bi++] === 1 : false;
          mat[r][c] = (r + c) % 2 === 0 ? !bit : bit;
        }
      }
    }
    upward = !upward;
  }

  // Tulis Format Info (15 bit, bit 0 = LSB, bit 14 = MSB)
  const fBit = (i: number) => ((FORMAT_L_MASK0 >> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) mat[8][i] = fBit(14 - i);
  mat[8][7] = fBit(8);
  mat[8][8] = fBit(7);
  mat[7][8] = fBit(6);
  for (let i = 9; i < 15; i++) mat[14 - i][8] = fBit(14 - i);

  for (let i = 0; i < 8; i++) mat[8][n - 1 - i] = fBit(i);
  for (let i = 8; i < 15; i++) mat[n - 15 + i][8] = fBit(i);

  return mat;
}

export function qrSvgPath(text: string, margin = 2): { viewBox: number; path: string } {
  const m = qrMatrix(text);
  const n = m.length;
  let d = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (m[r][c]) d += `M${c + margin} ${r + margin}h1v1h-1z`;
    }
  }
  return { viewBox: n + margin * 2, path: d };
}
