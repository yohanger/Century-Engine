import { RadianceError } from '../core/RadianceError.js';
export type Vec3 = readonly [
  number,
  number,
  number
];
export type Bounds = readonly [
  number,
  number,
  number,
  number,
  number,
  number
];
export type Matrix = readonly number[];
export function invalid(message: string): never {
  throw new RadianceError('INVALID_ARGUMENT', message);
}
export function finite(v: readonly number[]): boolean {
  return v.every(Number.isFinite);
}
export function emptyBounds(): Bounds {
  return [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
}
export function union(a: Bounds, b: Bounds): Bounds {
  return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])];
}
export function pointBounds(p: Vec3): Bounds {
  return [...p, ...p];
}
export function overlaps(a: Bounds, b: Bounds): boolean {
  return a[0] <= b[3] && a[3] >= b[0] && a[1] <= b[4] && a[4] >= b[1] && a[2] <= b[5] && a[5] >= b[2];
}
export function validBounds(b: Bounds): void {
  if (b.length !== 6 || !finite(b) || b[0] > b[3] || b[1] > b[4] || b[2] > b[5])
    invalid('Invalid bounds');
}
export function transform(m: Matrix, p: Vec3, w = 1): Vec3 {
  return [m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]! * w, m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]! * w, m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]! * w];
}
export function inverse(m: Matrix): Matrix {
  if (m.length !== 16 || !finite(m) || m[3] !== 0 || m[7] !== 0 || m[11] !== 0 || m[15] !== 1)
    invalid('Expected finite affine column-major matrix');
  const [a, b, c, , d, e, f, , g, h, i] = m as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number
  ];
  const det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e);
  if (det === 0 || !Number.isFinite(det))
    invalid('Singular transform');
  const r = [(e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det, 0, (f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det, 0, (d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det, 0, 0, 0, 0, 1];
  const t = transform(r, [m[12]!, m[13]!, m[14]!], 0);
  r[12] = -t[0];
  r[13] = -t[1];
  r[14] = -t[2];
  if (!finite(r))
    invalid('Non-finite inverse transform');
  return r;
}
export function transformBounds(m: Matrix, b: Bounds): Bounds {
  let out = emptyBounds();
  for (let k = 0; k < 8; k++)
    out = union(out, pointBounds(transform(m, [b[k & 1 ? 3 : 0], b[k & 2 ? 4 : 1], b[k & 4 ? 5 : 2]])));
  validBounds(out);
  return out;
}
export function rayBox(b: Bounds, o: Vec3, d: Vec3, limit: number): number {
  let lo = 0, hi = limit;
  for (let k = 0; k < 3; k++) {
    const p = o[k]!, v = d[k]!, min = b[k]!, max = b[k + 3]!;
    if (v === 0) {
      if (p < min || p > max)
        return Infinity;
      continue;
    }
    let a = (min - p) / v, c = (max - p) / v;
    if (a > c)
      [a, c] = [c, a];
    lo = Math.max(lo, a);
    hi = Math.min(hi, c);
    if (lo > hi)
      return Infinity;
  }
  return lo;
}
export function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
export function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
export function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
export function rayTriangle(o: Vec3, d: Vec3, a: Vec3, b: Vec3, c: Vec3, limit: number): number {
  const e = sub(b, a), f = sub(c, a), p = cross(d, f), det = dot(e, p);
  if (det === 0 || !Number.isFinite(det))
    return Infinity;
  const t = sub(o, a), u = dot(t, p) / det;
  if (u < 0 || u > 1)
    return Infinity;
  const q = cross(t, e), v = dot(d, q) / det;
  if (v < 0 || u + v > 1)
    return Infinity;
  const dist = dot(f, q) / det;
  return dist >= 0 && dist <= limit ? (dist === 0 ? 0 : dist) : Infinity;
}
