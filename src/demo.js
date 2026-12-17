// Timings in the original films. Cuts run at normal speed and keep the
// same player actions. Omit a name to play that scene in full.
export const edits = {
  morning: [[3.62, 11.55]],
  case: [[4.86, 13.97]],
  shuttle: [
    [1.6, 5.56],
    [7.19, 9.8],
  ],
  clinic: [[0, 2.79]],
  unclip: [[0, 5.88]],
  lift: [[0.23, 2.84]],
  radio: [[0, 2.95]],
  train: [
    [0, 9.28],
    [16.8, 19.98],
  ],
  siam: [
    [0, 1.58],
    [3.48, 8.25],
  ],
  video: [
    [0, 2.35],
    [4.91, 8.55],
  ],
  ride: [[2.81, 10.61]],
  crow: [[2.7, 8.34]],
  shield: [
    [1.34, 5.22],
    [6.31, 9.17],
  ],
  gate: [[0, 9.54]],
  victory: [[0, 5.18]],
  reunion: [[2.87, 6.17]],
  family: [[3.52, 9.8]],
  admit: [
    [2.4, 6.56],
    [7.62, 11.7],
  ],
  ward: [[0, 2.63]],
  bedside: [[5.14, 11.85]],
  sight: [
    [3.3, 6.59],
    [8.79, 16.62],
  ],
  leash: [
    [0, 5.95],
    [8.68, 11.39],
    [16.71, 21.23],
  ],
}

// The presenter cut leaves the time-consuming actions (including the
// rescue, the round trip upstairs and both stages of the fight) playable.
// Preserve a little quiet on the last shot even when the pitch is tight.
export const showEdits = {
  ...edits,
  // Hold through the whistle and Dispatch's two clues.
  morning: [[4.45, 14.3]],
  case: [
    [6.04, 7.5],
    [8.72, 13.92],
  ],
  shuttle: [
    [2.78, 5.5],
    [7.17, 9.8],
  ],
  clinic: [[0, 2.37]],
  unclip: [[0, 8.53]],
  lift: [
    [0.22, 1.01],
    [1.8, 3.12],
  ],
  radio: [[0, 2.75]],
  train: [
    [2.57, 11.88],
    [16.82, 18.34],
  ],
  siam: [[3.42, 8.51]],
  buckle: [[0, 0.94]],
  video: [
    [0, 1.73],
    [3.59, 4.88],
    [5.12, 8.51],
  ],
  ride: [
    [0, 2.18],
    [7.65, 10.13],
  ],
  crow: [[2.73, 5.98]],
  shield: [
    [1.33, 2.69],
    [3.28, 5.18],
    [6.7, 8.88],
  ],
  gate: [[0, 5.72]],
  victory: [[0, 3.32]],
  overboard: [[2.66, 6.76]],
  family: [[3.56, 9.28]],
  admit: [[5.54, 8.29]],
  ward: [[0, 1.42]],
  bedside: [
    [5.15, 7.83],
    [8.14, 11.67],
  ],
  sight: [
    [3.31, 6.53],
    [9.33, 16.62],
  ],
  leash: [
    [1.19, 11.67],
    [16.76, 20.64],
  ],
}
export function editFilm(name, duration, cues, draw, presenting = false) {
  const windows = (presenting ? showEdits : edits)[name]
  if (!windows) return { length: duration, cues, draw }
  let length = 0
  const audio = [],
    timeline = []
  for (const [start, end] of windows) {
    if (start < 0 || end <= start || end > duration) throw Error('Invalid film edit ' + name)
    if (length) audio.push([length, ''])
    for (const [time, line, effect] of cues) {
      if (time >= start && time < end) audio.push([length + time - start, line, effect])
    }
    const offset = length
    length += end - start
    timeline.push({ until: length, from: start - offset })
  }
  const sourceTime = (time) => {
    const cut = timeline.find((i) => time < i.until) ?? timeline.at(-1)
    return time + cut.from
  }
  return { length, cues: audio, sourceTime, draw: (time, dt) => draw(sourceTime(time), dt) }
}
