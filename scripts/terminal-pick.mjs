import { strict as assert } from 'node:assert'

// Read only the visible clue labels in the shipped game. Other passengers
// can cross the same column, so confirm the selection on the info strip.
export async function selectCase(p, count, hesitate = false) {
  await p.waitForFunction(
    (n) => document.querySelectorAll('#targets .gold').length === n && document.querySelector('#targets .mint'),
    count
  )
  for (let attempt = 0; attempt < 3; attempt++) {
    const candidates = await p.evaluate(() => {
      const visible = (q) => [...document.querySelectorAll('#targets ' + q)].filter((e) => !e.hidden)
      const point = (e) => {
        const r = e.getBoundingClientRect()
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
      }
      const pairs = visible('.mint')
        .filter((el) => el.textContent === '● ●')
        .map(point)
      return visible('.gold')
        .map(point)
        .map((q) => ({
          ...q,
          separation: Math.min(...pairs.filter((t) => t.y < q.y).map((t) => Math.abs(t.x - q.x))),
        }))
        .sort((a, b) => a.separation - b.separation)
    })
    assert.equal(candidates.length, count)
    for (const gold of candidates) {
      if (hesitate) await p.mouse.move(gold.x, gold.y, { steps: 9 })
      await p.mouse.click(gold.x, gold.y)
      await p.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      )
      const label = await p.locator('#filters').textContent()
      if (label.includes('Silver case') && label.includes('Two clicks')) return
    }
  }
  throw Error('The selected person did not match both clues.')
}
