// Separate practice runs let players revisit all three team prototypes.
// The story checkpoint is untouched even after an error or a failed trial.
export const trials = [
  {
    id: 'airport',
    title: 'Terminal Watch',
    target: 'Match a silver case to two clicks.',
    instructions:
      'Use <b>F · Scent</b> to reveal the silver cases, then <b>Q · Listen</b> for two clicks. Select the one passenger with both a gold diamond and two mint dots. Bark with E.',
  },
  {
    id: 'memory',
    title: 'Save My World',
    target: 'Follow the red radio through two handoffs.',
    instructions:
      'Remember the last holder. Look for the same hat, shirt and accessories in the crowd. Use <b>R · Replay</b> once or <b>F · Sniff</b> to narrow the field. Select and bark with E.',
  },
  {
    id: 'pier',
    title: 'One Bark',
    target: 'Find a fever scent in a crowd of 24.',
    instructions:
      'Use <b>F · Scent</b> to spot the amber trails. Tap a passenger to follow. Get close and wait for <b>Fever scent</b>. You have one bark.',
  },
]
const seconds = (t) => (t / 1000).toFixed(2) + ' s'
export function trialMenu(g, best) {
  const pick = (i) => {
    g.trial = { line: i < 0 ? [0, 1, 2] : [i], index: 0, results: [], faults: 0, relaxed: g.options.relaxed }
    g.story = { seed: crypto.getRandomValues(new Uint32Array(1))[0], log: [], retries: 0 }
    trialBrief(g)
  }
  const rows = trials.map(({ title, id }, i) => [
    title + (!best[id] ? '' : ' · ' + seconds(best[id])),
    () => pick(i),
  ])
  const record = best.all ? ' Fastest full run · ' + seconds(best.all) + '.' : ''
  g.panel(
    'Practice   /   K9 unit',
    'Scent trials',
    '<p>Practice one search or try all three with larger crowds. Your story checkpoint stays saved.' +
      record +
      '</p>',
    [...rows, ['All three', () => pick(-1)], ['Back', () => g.home()]],
    () => g.home(),
    'mode-list'
  )
}
export function trialBrief(g) {
  const t = g.trial,
    item = trials[t.line[t.index]]
  const back = () => g.trials()
  g.panel(
    'Trial   /   ' + (t.index + 1) + ' of ' + t.line.length,
    item.title,
    '<p><b>' +
      item.target +
      '</b></p><p>' +
      item.instructions +
      '</p><p><small>Best time includes 3 s per mistake. A retry adds 5 s.' +
      (g.options.relaxed ? ' Records pause in relaxed mode.' : '') +
      '</small></p>',
    [
      ['Start trial', () => g.enter(item.id)],
      ['Trials', back],
      ['Title', () => g.home()],
    ],
    back
  )
}
export function trialWon(g, s, best, save) {
  const t = g.trial,
    item = trials[t.line[t.index]]
  let time = Math.round(s.elapsed * 1000) + s.misses.length * 3000 + t.faults * 5000
  const clean = !s.misses.length && !t.faults
  t.results.push(time)
  t.faults = 0
  t.relaxed ||= g.options.relaxed
  const final = t.index === t.line.length - 1
  const sum = t.results.reduce((a, b) => a + b, 0)
  const record = (k, v) => {
    if (t.relaxed || (best[k] && v >= best[k])) return false
    best[k] = v
    return true
  }
  let pb = record(item.id, time)
  if (final && t.index > 0) pb = record('all', sum) || pb
  if (pb) save(best)
  const back = () => g.trials()
  const next = () => {
    t.index++
    trialBrief(g)
  }
  const reroll = () => {
    t.index = 0
    t.results = []
    t.relaxed = g.options.relaxed
    g.story.seed = crypto.getRandomValues(new Uint32Array(1))[0]
    g.story.log = []
    trialBrief(g)
  }
  let message =
    '<p><b>' +
    item.title +
    ' · ' +
    seconds(time) +
    '</b> &nbsp; ' +
    (clean ? 'First try.' : 'You found them.') +
    '</p>'
  if (t.line.length > 1) message += '<p>' + t.results.length + ' of 3 complete · ' + seconds(sum) + '</p>'
  if (pb) message += '<p>New personal best.</p>'
  g.panel(
    'K9 unit   /   Scent trials',
    final && t.line.length > 1 ? 'All three clear' : 'Good nose!',
    message,
    [
      [final ? 'New crowd' : 'Next trial', final ? reroll : next],
      ['Trials', back],
      ['Title', () => g.home()],
    ],
    back
  )
}
