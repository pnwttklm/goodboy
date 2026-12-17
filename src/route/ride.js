import { V, sin, ramp, glow, shadow } from '../stage.js'
import { performer, motorCab } from './chinatown.js'
import { pool, wet } from './air.js'

export function rideOut(g, view, crowd, key) {
  const { scene, mochi, krit, shot, render } = view
  const taxi = motorCab(scene),
    dao = performer(scene)
  const mirror = wet(scene, 21, 47, 0, 0.48)
  const a = new V(),
    b = new V()
  g.story.robbery = true
  taxi.scale.setScalar(1.16)
  glow(taxi, 0xffd88c, 0, 0.83, 1.55, 1.42, 1.19, 0.79)
  shadow(taxi, 0, 0.063, 0, 3.14, 5.67, 0.86)
  pool(taxi, 0xffc97a, 0, 0.032, 2.51, 3.29, 4.5, 0.35)
  crowd.start()
  crowd.finish()
  g.score('neon')
  g.sequence(
    'ride',
    12.34,
    null,
    [
      [0.21, 'Dao|There it is! Good boy.', 'pickup'],
      [2.89, 'Dao|You two need a ride? Who’s driving?'],
      [5.24, 'Krit|I was hoping you would.', 'wag'],
      [7.78, 'Dao|Sanam Luang. Hang on to those ears.', 'motor'],
      [10.04, '', 'horn'],
    ],
    (t) => {
      mirror(t)
      if (t < 7.57) {
        taxi.position.set(1.92, 0, -2.14)
        mochi.place(t, -0.24, 0.81, 2.12, 'wag')
        krit.place(t, -1.36, 0.57, 1.45, t > 5 ? 'offer' : 'idle')
        dao.place(t, 0.69, 0.24, -0.92, t < 3.12 ? 'pet' : 'idle')
        const take = ramp(0.76, 2.43, t)
        mochi.mouth.getWorldPosition(a)
        dao.hand.getWorldPosition(b)
        key.position.lerpVectors(a, b, take)
        key.position.y -= 0.069
        key.rotation.z = 0.21 * sin(t * 4)
        key.visible = t < 3.44
        if (t < 3.22)
          shot(t, 0, 3.22, [1.69, 1.16, 2.84, 0.24, 0.68, 0.66, 44], [1.13, 0.88, 2.21, 0.18, 0.62, 0.69, 39])
        else
          shot(
            t,
            3.22,
            7.57,
            [0.19, 1.12, 4.21, -0.55, 1.11, 0.52, 43],
            [-0.12, 1.29, 3.83, -0.58, 1.13, 0.58, 41]
          )
        render()
      } else {
        const z = -9.12 + 4.6 * (t - 7.57)
        key.visible = false
        taxi.position.set(0.42, 0.043 + 0.02 * sin(t * 17), z)
        dao.place(t, 0.42, z + 0.12, 0, 'sit', 0, 0.31)
        dao.torso.rotation.x = 0.184
        for (const { arm, fore } of dao.arms) {
          arm.rotation.x = -0.79
          fore.rotation.x = -0.87
        }
        krit.place(t, 0.17, z - 0.9, 0, 'sit', 0, 0.3)
        mochi.place(t, 0.81, z - 0.62, -0.13, 'sit', 0, 0.85)
        for (const q of [krit, mochi, dao]) q.shade.visible = false
        if (t < 10.35)
          shot(
            t,
            7.57,
            10.35,
            [-3.84, 1.23, z + 5.13, 0.27, 1.04, z, 42],
            [-2.53, 1.11, z + 4.91, 0.41, 1.12, z, 41]
          )
        else
          shot(
            t,
            10.35,
            12.34,
            [4.12, 1.34, z + 1.27, 0.41, 1.02, z, 36],
            [5.55, 1.4, z - 4.88, 0.95, 0.98, z - 0.49, 44]
          )
        render(false)
      }
    },
    () => g.enter('field')
  )
}
