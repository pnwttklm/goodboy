// The camera changes, the dog's world position doesn't. Camera yaw 0 looks
// down the negative Z axis. The skinned dog's nose is along positive Z.
import { PI, sin, cos, clamp, mix } from '../math.js'

const delta = (a, b) => Math.atan2(sin(b - a), cos(b - a))
const bounds = [
  [-9.6, 9.6, -7.32, 7.08],
  [-9.3, 9.3, -7, 7.06],
  [-4.52, 4.52, -2.6, 5.55],
]
export const travelKey = (code) => /^(Key[WASDJL]|Shift(Left|Right))$/.test(code)
export class DogDrive {
  constructor(kind, reduced = false) {
    this.kind = kind
    this.reduced = reduced
    this.keys = new Set()
    this.restart()
  }
  restart() {
    this.close = false
    this.eyes = false
    this.tracking = false
    this.x = this.yaw = this.pitch = this.stride = 0
    this.a = PI
    this.z = this.kind === 2 ? 3.92 : 5.54
    this.roamed = false
    this.release()
  }
  release() {
    this.keys.clear()
    this.stickX = this.stickY = this.vx = this.vz = this.speed = 0
  }
  click(q) {
    this.close = !this.close
    this.release()
    if (this.close) {
      this.pitch = 0
      this.tracking = !!q
      if (q) this.yaw = this.bearing(q)
      this.a = PI - this.yaw
    }
  }
  bearing(q) {
    return Math.atan2(q.x - this.x, this.z - q.z)
  }
  turn(dx, dy, width, height) {
    this.tracking = false
    this.yaw += (dx * 3.42) / Math.max(500, width)
    this.pitch = clamp(
      this.pitch - (dy * 1.74) / Math.max(height, 400),
      this.eyes ? -1.53 : -1.08,
      this.eyes ? 1.23 : 0.76
    )
  }
  face(q) {
    this.tracking = !!q
    this.yaw = q ? this.bearing(q) : PI - this.a
    this.pitch = 0
  }
  // Resolve a circular footprint and allow sliding along the edges. A moving
  // crowd member never drags an idle dog away while the player reviews a clip.
  move(dx, dz, obstacles) {
    let x = this.x + dx,
      z = this.z + dz
    const [x0, x1, z0, z1] = bounds[this.kind]
    for (let i = 0; i < 2; i++) {
      for (const q of obstacles) {
        const dX = x - q.x,
          dZ = z - q.z
        const min = q.radius ?? 0.64
        if (Math.abs(dX) > min || Math.abs(dZ) > min) continue
        const d = Math.hypot(dX, dZ)
        if (d < 0.0001) {
          x -= dx
          z -= dz
          continue
        }
        if (d >= min) continue
        const nudge = Math.min(min - d, Math.hypot(dx, dz) * 1.07) / d
        x += dX * nudge
        z += dZ * nudge
      }
      x = clamp(x, x0, x1)
      z = clamp(z, z0, z1)
    }
    this.x = x
    this.z = z
  }
  advance(dt, target, obstacles = []) {
    if (!this.close || dt <= 0) return
    const pressed = (key) => +this.keys.has('Key' + key)
    const turn = pressed('L') - pressed('J')
    if (turn) this.tracking = false
    this.yaw += turn * dt * 2.55
    if (target && this.tracking) {
      const d = Math.hypot(target.x - this.x, target.z - this.z)
      if (d > 0.77) this.yaw += delta(this.yaw, this.bearing(target)) * (1 - Math.exp(-10 * dt))
    }
    const f = pressed('W') - pressed('S') - this.stickY,
      r = pressed('D') - pressed('A') + this.stickX
    const magnitude = Math.hypot(f, r)
    const sprint =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || Math.hypot(this.stickX, this.stickY) > 0.9
    const max = (sprint ? 5.68 : 2.98) / Math.max(1, magnitude)
    const x = (sin(this.yaw) * f + cos(this.yaw) * r) * max
    const z = (-cos(this.yaw) * f + sin(this.yaw) * r) * max
    const startX = this.x,
      startZ = this.z
    const n = Math.ceil(dt * 82)
    const step = dt / n,
      smooth = 1 - Math.exp(-step * (magnitude ? 15 : 25))
    for (let i = 0; i < n; i++) {
      this.vx = mix(this.vx, x, smooth)
      this.vz = mix(this.vz, z, smooth)
      if (this.vx * this.vx + this.vz * this.vz > 0.0006) this.move(this.vx * step, this.vz * step, obstacles)
    }
    const distance = Math.hypot(this.x - startX, this.z - startZ)
    this.speed = Math.min(distance / dt, 6.2)
    this.stride += distance
    if (this.stride > 0.01) this.roamed = true
    const aim = !this.eyes && this.speed > 0.12 ? Math.atan2(this.vx, this.vz) : PI - this.yaw
    this.a += delta(this.a, aim) * (1 - Math.exp(-dt * (this.speed > 0.12 ? 14 : 6.8)))
  }
  // A shoulder boom with an off-axis composition leaves the centre of the
  // screen available for target acquisition. Z puts the lens at eye height.
  camera(v, t) {
    const { cam } = v
    const wide = cam.aspect > 1.1
    const motion = this.reduced ? 0 : clamp(this.speed / 5.6)
    const sway = sin(this.stride * 3.63) * motion
    const height = this.eyes ? 0.815 : 1.088
    const bob = sin(this.stride * 7.26) * motion * (this.eyes ? 0.017 : 0.013)
    if (!this.eyes) this.pitch = clamp(this.pitch, -1.08, 0.76)
    const pitch = this.pitch + (this.eyes ? 0.034 : -0.06)
    const rear = this.eyes ? -0.27 - 0.19 * clamp((-this.pitch - 0.34) / 0.94) : wide ? 1.88 : 2.1
    const side = this.eyes ? 0 : wide ? 0.54 : 0.255
    const h = height + bob + (this.eyes ? 0 : Math.max(-0.54, -sin(this.pitch) * rear * 0.83))
    const reach = this.eyes ? rear : rear * cos(this.pitch)
    const x = this.x - sin(this.yaw) * reach + cos(this.yaw) * (side + sway * 0.013)
    const z = this.z + cos(this.yaw) * reach + sin(this.yaw) * (side + sway * 0.013)
    cam.position.set(x, h, z)
    const inward = this.eyes ? 0 : side * 0.148
    const a = this.yaw - inward
    cam.lookAt(x + sin(a) * cos(pitch), h + sin(pitch), z - cos(a) * cos(pitch))
    cam.rotateZ((this.eyes ? 0.009 : 0.004) * sway)
    cam.fov = clamp((this.eyes ? 67 : 58) + motion * 6 + Math.max(0, 1.36 - cam.aspect) * 28, 55, 94)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
}
