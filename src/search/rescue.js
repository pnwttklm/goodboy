import { clamp, damp } from '../math.js'
// Pulling on the leash keeps it taut, so the player can concentrate on steering.
// A bark clears the next crossing but the noise carries down the corridor.
export class Evacuation {
  constructor(seed, emit) {
    const side = seed % 2 ? 1 : -1
    this.emit = emit
    this.lanes = [
      { z: 4.46, side },
      { z: 8.12, side: -side },
    ]
    this.x = 0
    this.z = 1.62
    this.t = 0
    this.air = 22
    this.pulling = false
    this.cool = 0
    this.hx = 0.65
    this.hz = 0.31
    this.count = 0
    this.running = 0
    this.heading = 0
    this.speed = 0
    this.wait = false
  }
  get next() {
    return this.lanes.find((q) => !q.cleared)
  }
  get distance() {
    return this.next ? this.next.z - this.z : Infinity
  }
  get done() {
    return this.z >= 11.85
  }
  action(k) {
    if (k === 'paw' || k === 'wait') this.pulling = true
    if (k === 'bark' && !this.cool) {
      this.emit('bark')
      this.cool = 1.51
      if (this.distance < 3.51) {
        this.clear()
        this.count++
      }
    }
  }
  clear() {
    const lane = this.next
    lane.cleared = true
    lane.at = this.t
    this.wait = false
    this.emit('lead')
  }
  tick(dt, x, z, relaxed) {
    this.t += dt
    this.cool = Math.max(this.cool - dt, 0)
    if (z > 0.1 || Math.abs(x) > 0.1) this.pulling = true
    if (this.done || !this.pulling || this.air <= 0) return
    if (!relaxed) this.air = Math.max(0, this.air - dt)
    const previousX = this.x
    this.x = clamp(this.x + clamp(x, -1, 1) * dt * 4.45, -4.36, 4.36)
    let lane = this.next
    if (lane && this.distance < 1.16) {
      if (this.x * lane.side > 1.61) this.clear()
      else if (!this.wait) {
        this.wait = true
        this.emit('alarm')
      }
    }
    this.running = this.wait ? 0 : 1.68
    this.z += dt * this.running
    // The exit is along +Z. Turn into each gap, even when the crowd stops
    // forward motion. Measure displacement so the legs stop at the rail.
    const lateral = dt > 0 ? (this.x - previousX) / dt : 0
    this.speed = Math.hypot(lateral, this.running)
    const target = Math.atan2(lateral, this.running)
    this.heading = damp(this.heading, target, 16, dt)
    this.hz = this.z - 1.36
    this.hx += (this.x + 0.21 - this.hx) * (1 - Math.exp(-dt * 3.2))
  }
}
