import { clamp } from '../math.js'
export const rampHeight = (z) => clamp((z + 17) / 26) * 7.8
