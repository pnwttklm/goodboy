import { prepareCast } from '../cast.js'
import { surface, disposeScene } from '../surface.js'
import { lightSet } from '../light.js'
import { districtScene } from './journey.js'

// Only the next large district is kept. No future dialogue, physics ticks,
// random events or save writes run while the current scene is on screen.
const after = {
  airport: 'motorway',
  motorway: 'cloud',
  cloud: 'siam',
  siam: 'yaowarat',
  memory: 'field',
}

export class NextDistrict {
  plan(g) {
    const next = after[g.id]
    if (!next || this.id || g.presenter?.single || globalThis.LOW) return
    if (next === 'cloud' && !g.story.puppy) return
    const source = g.id
    this.id = next
    const valid = () => this.id === next && g.id === source && g.presenter && g.mode !== 'loading'
    const build = async () => {
      if (!valid()) return
      try {
        await prepareCast(next)
        if (!valid()) return
        const level = districtScene(g, {}, next)
        this.level = level
        const { scene, cam } = level.view
        lightSet(next, level.view)
        // Do not force synchronous compilation on devices without
        // KHR_parallel_shader_compile. The CPU scene is still ready.
        const renderer = surface()
        if (renderer.extensions.has('KHR_parallel_shader_compile')) {
          await renderer.compileAsync(scene, cam)
        }
      } catch (err) {
        if (this.id === next && this.level) {
          disposeScene(this.level.view.scene)
          this.level = null
        }
        console.warn('Preparing ' + next + ' at its chapter boundary instead.', err)
      }
    }
    if (globalThis.requestIdleCallback) requestIdleCallback(build, { timeout: 1160 })
    else setTimeout(build, 180)
  }
  take(id, story) {
    const next = this.id === id && this.level
    if (!next) {
      this.release()
      return
    }
    // Bind the live inventory only after the current chapter's last action.
    next.s.story = story
    this.level = null
    this.id = null
    return next
  }
  release() {
    if (this.level) disposeScene(this.level.view.scene)
    this.level = null
    this.id = null
  }
}
