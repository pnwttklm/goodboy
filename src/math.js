export const { sin, cos, abs, max, min, floor, round, hypot, sqrt, atan2, PI } = Math
export const TAU = PI * 2
export const clamp = (x, a = 0, b = 1) => max(a, min(x, b))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const ramp = (a, b, x) => smooth((x - a) / (b - a))
export const bell = (t, a, b, d = 0.3) => ramp(a - d, a, t) * ramp(b + d, b, t)
export const delta = (a, b) => atan2(sin(b - a), cos(b - a))
export const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt))
export const mod = (a, n) => ((a % n) + n) % n
export const seq = (n) => Array.from({ length: n }, (_, i) => i)
export const pad = (n, k = 2) => String(n).padStart(k, '0')
export function random(seed) {
  let n = seed >>> 0
  const r = (a = 0, b = 1) => {
    n = (n + 0x6d2b79f5) | 0
    let v = Math.imul(n ^ (n >>> 15), 1 | n)
    v ^= v + Math.imul(v ^ (v >>> 7), 61 | v)
    return a + ((b - a) * ((v ^ (v >>> 14)) >>> 0)) / 4294967296
  }
  r.int = (n) => floor(r(0, n))
  r.pick = (arr) => arr[r.int(arr.length)]
  r.chance = (p) => r() < p
  return r
}
export const shift = (c, b) =>
  [16, 8, 0].reduce((v, s) => v | (clamp(round(((c >> s) & 255) * b), 0, 255) << s), 0)
export const colorMix = (a, b, k) =>
  [16, 8, 0].reduce((v, s) => v | (round(mix((a >> s) & 255, (b >> s) & 255, k)) << s), 0)
export function shuffle(a, r) {
  const bag = [...a]
  for (let i = bag.length - 1; i > 0; i--) {
    let j = r.int(i + 1)
    ;[bag[i], bag[j]] = [bag[j], bag[i]]
  }
  return bag
}
