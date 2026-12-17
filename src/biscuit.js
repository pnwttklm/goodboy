import { T, add, node, bake, paint, ball } from './stage.js'

// Same broken seam seen from opposite sides, before and after the journey.
export function halfBiscuit(parent, saved = false) {
  const half = node(parent)
  const s = saved ? 1 : -1
  const edge = new T.Shape()
  edge.moveTo(0, -0.061)
  edge.lineTo(-0.008, -0.036)
  edge.lineTo(0.005, -0.012)
  edge.lineTo(-0.005, 0.022)
  edge.lineTo(0.006, 0.037)
  edge.lineTo(0, 0.061)
  edge.bezierCurveTo(0.086 * s, 0.061, 0.086 * s, -0.061, 0, -0.061)
  const crumb = new T.ExtrudeGeometry(edge, {
    depth: 0.017,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 2,
    curveSegments: 12,
  })
  add(half, new T.Mesh(crumb, paint(0xe69a42)), -0.026 * s, 0, 0)
  for (const [x, y] of [
    [0.021, -0.027],
    [0.023, 0.025],
    [0.043, 0],
  ]) {
    for (const z of [-0.002, 0.019]) ball(half, 0x925123, (x - 0.026) * s, y, z, 0.005, 0.005, 0.002)
  }
  bake(half)
  half.rotation.set(-0.83, s * 0.83, 0.2)
  return half
}
