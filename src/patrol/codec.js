// Mono 4-bit adaptive differential PCM. Each cue starts with a fresh
// predictor. No asynchronous media decoder or speech engine at playback.
const stepSize = [
  7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97,
  107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724,
  796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026,
  4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500,
  20350, 22385, 24623, 27086, 29794, 32767,
]
const adjust = [-1, -1, -1, -1, 2, 4, 6, 8]
function convert(audio, data, encode) {
  let index = 0,
    sample = 0
  for (let i = 0; i < audio.length; i++) {
    const step = stepSize[index],
      shift = (i & 1) * 4
    let n
    if (encode) {
      const delta = audio[i] * 32767 - sample
      n = Math.min(7, Math.floor((4 * Math.abs(delta)) / step)) + (delta < 0 ? 8 : 0)
      data[i >> 1] |= n << shift
    } else n = (data[i >> 1] >> shift) & 15
    const change = (step >> 3) + (n & 4 ? step : 0) + (n & 2 ? step >> 1 : 0) + (n & 1 ? step >> 2 : 0)
    sample = Math.min(32767, Math.max(-32768, sample + (n & 8 ? -change : change)))
    index = Math.min(88, Math.max(0, index + adjust[n & 7]))
    if (!encode) audio[i] = sample / 32768
  }
}
export function packVoice(samples) {
  const bytes = new Uint8Array(Math.ceil(samples.length / 2))
  convert(samples, bytes, true)
  return bytes
}

export function unpackVoice(bytes, destination) {
  convert(destination, bytes, false)
  return destination
}
