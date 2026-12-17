import sections from '../assets/city/banks.js'
import { clamp, mix } from '../math.js'

// X follows the river and -Z crosses it. Each paired bank is sampled from
// the two edges of the same quad strip in Bangkok_Master_WIP.blend.
export function shore(x, side = -1) {
  const i = clamp(Math.floor((x - sections[0][0]) / (sections[1][0] - sections[0][0])), 0, sections.length - 2)
  const a = sections[i],
    b = sections[i + 1],
    n = side < 0 ? 1 : 2
  return mix(a[n], b[n], clamp((x - a[0]) / (b[0] - a[0])))
}
export const reach = [sections[0][0], sections.at(-1)[0]]
