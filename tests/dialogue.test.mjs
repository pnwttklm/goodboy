import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { dialogue } from '../src/dialogue.js'

test('All lines with speakers and both recall scenes have Thai captions', async () => {
  const lines = new Set([
    '“Mochi? I can’t see. Are you there?”',
    'Two short notes. Somewhere to your left.',
    'Krit|There’s that happy tail. We’ll run together.',
    'Krit|I feel your tail against my knee. I’m ready.',
    'Krit|You always know when I need that.',
  ])
  for (const file of [
    'search/play',
    'search/pull',
    'sim',
    'river',
    'flood',
    'hospital',
    'ward',
    'route/films',
    'route/ride',
    'route/campus',
    'route/park',
  ]) {
    const source = await readFile('src/' + file + '.js', 'utf8')
    for (const m of source.matchAll(/['"]([A-Z][a-zA-Z., ]+\|[^'"\n]+)['"]/g)) {
      if (file === 'route/campus' && m[1].startsWith('MIT|')) continue
      if (!m[1].startsWith('BKK|') && !m[1].includes(' |')) lines.add(m[1])
    }
  }
  assert.ok(lines.size >= 140)
  for (const line of lines) {
    assert.equal(dialogue(line, false), line)
    const translation = dialogue(line, true).split('|')
    assert.equal(translation.length, line.split('|').length, line)
    for (const chunk of translation) assert.match(chunk, /[ก-๙]/, line)
  }
  assert.equal(dialogue('New|Extra line', true), 'New|Extra line')
})
