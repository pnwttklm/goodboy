import { V, PI, sin, ramp, T } from '../stage.js'
import { hide, $ } from '../ui.js'
import { lastTrain } from './transit.js'

export function films({ g, id, s, view, world, cam, fx, objects, pose, ambience }) {
  const { shot, mochi, krit, render } = view
  const { plan } = s,
    at = new V(),
    up = new V(0, 1, 0),
    grab = new T.Quaternion()
  const tracks = { motorway: 'chase', cloud: 'shift', siam: 'chase', yaowarat: 'neon', field: 'yak' }
  const score = () => g.score(s.phase === 'pack' ? 'keepers' : tracks[id])
  let onset = 0
  // Movie-only poses are local overrides. Enter always returns to the same
  // simulation coordinates as watching the entire shot.
  function roll(name, seconds, title, cues, draw, done = () => {}, connected = s.linked, actors = (t) => true) {
    $('red').style.opacity = 0
    hide('talk')
    g.sayUntil = 0
    onset += 11
    g.sequence(
      name,
      seconds,
      title,
      cues,
      (t, dt) => {
        const now = s.time + t + onset
        // A second pose in the same frame would consume the animation delta
        // and freeze the ears, legs and hands at the gameplay pose.
        if (actors(t)) pose(now, dt, true)
        ambience(now, true)
        const lead = draw(t, now)
        render(lead ?? connected, 0.43)
      },
      () => {
        $('red').style.opacity = 0
        done()
      }
    )
  }
  function highway() {
    const van = world.van
    g.score('silence')
    g.dark('Krit|Mochi? I can’t see. Are you there?', 'E  ·  Bark', () => {
      g.fx('bark')
      g.score('quiet')
      roll(
        'shuttle',
        9.8,
        ['AIRPORT MOTORWAY    /    07:02', 'The last exit'],
        [
          [0.15, 'Airport shuttle|This is as far as I can take you.', 'motor'],
          [2.96, 'Dispatch|Cloud 11. Evacuation point, food hall on five…', 'static'],
          [5.67, 'Krit|Let me get my hand through the loop.', 'lead'],
          [8.01, 'Krit|There. You pick the way.'],
        ],
        (t, now) => {
          if (t < 3.55) {
            mochi.hide()
            krit.hide()
            van.position.z = 56.1 - 13 * ramp(-1.7, 3.51, t)
            shot(t, 0, 3.56, [-6.4, 14, 50.26, 1, 8.2, 38, 56], [-4.5, 10.58, 40.82, 0.8, 8.66, 43.82, 48])
          } else if (t < 7.15) {
            mochi.place(now, 0.3, 33, -0.65, 'listen', 0, 7.8)
            krit.place(now, -0.56, 34, 2.4, 'pet', 0, 7.8)
            krit.touch(mochi.head.localToWorld(at.set(0, 0.147, -0.057)), ramp(4.12, 5.67, t))
            shot(
              t,
              3.55,
              7.15,
              [2.73, 8.96, 34.05, 0, 8.78, 33.64, 45],
              [1.67, 8.59, 33.77, 0, 8.53, 33.63, 42]
            )
          } else shot(t, 7.15, 9.8, [-4, 14.52, 38, 0, 9.56, 15, 50], [0.81, 10.17, 37, 0.26, 8.49, 30, 58])
        },
        () => {
          van.position.z = 43.1
          score()
        },
        true,
        (t) => t >= 7.15
      )
    })
  }
  function arriveCloud() {
    score()
    roll(
      'clinic',
      7.37,
      ['01    /    SUKHUMVIT    •    5F', 'Cloud 11'],
      [
        [0.46, '', 'door'],
        [2.83, 'Krit|Coffee. I can hear the cups rattling.', 'sniff'],
        [5.11, 'Krit|Let me sit by the food stalls.'],
      ],
      (t) => {
        if (t < 3.74)
          shot(
            t,
            0,
            3.74,
            [4.8, 11.39, 14.64, -1.31, 4.2, -20.81, 65],
            [0.8, 7.93, 10.6, 1.2, 4.27, -17.24, 58]
          )
        else
          shot(
            t,
            3.74,
            7.37,
            [-0.72, 3.63, 13.91, -7.36, 2.64, 10.48, 53],
            [-2.14, 3.1, 13.25, -7.28, 2.43, 9.98, 47]
          )
      }
    )
  }
  // The navigation point is in front of the seat, at Krit's boots.
  // His hips stay on the slats in play and through both reverse shots.
  function onBench(now) {
    krit.place(now, plan.bench.x, plan.bench.z - 1.028, 0.19, 'seated', 0, 1.263)
    krit.head.rotation.y -= 0.5
  }
  function unlink() {
    g.score('quiet')
    roll(
      'unclip',
      8.53,
      null,
      [
        [0.08, 'Food hall PA|Emergency guidebooks. Game jam, seventh floor.', 'radio'],
        [3.52, 'Krit|Jasmine on the cover. Find it, Mochi.', 'sniff'],
        [4.14, null, 'lead'],
        [5.91, 'Krit|I’ll stay here. You know my whistle.'],
      ],
      (t, now) => {
        const m = ramp(4.44, 8.1, t)
        mochi.place(
          now,
          -5.82 + 0.94 * m,
          10.365 + 0.56 * m,
          -1.09 + 2.39 * m,
          t < 3.68 ? 'sniff' : 'listen',
          m > 0.1 && m < 1 ? 0.39 : 0,
          1.25
        )
        onBench(now)
        krit.head.rotation.y += m * 0.27
        krit.touch(mochi.harness.getWorldPosition(at), 0.77 + 0.23 * ramp(1.27, 3.72, t) - ramp(4.14, 5.79, t))
        shot(
          t,
          0,
          8.53,
          [-4.26, 2.79, 12.52, -6.02, 1.975, 10.017, 44],
          [-4.15, 2.26, 11.83, -5.95, 1.913, 10, 46]
        )
        return t < 4.14
      },
      () => {
        g.score('shift')
        g.say('Krit|Bring the guidebook back to me.')
      },
      true,
      () => false
    )
  }
  function lift(up) {
    const { lift: q, upstairs: r } = plan
    roll(
      'lift',
      3.51,
      null,
      [
        [0.28, '', 'door'],
        [1.87, up ? 'Lift|Seventh floor.' : 'Lift|Fifth floor. Food hall.', 'bell'],
      ],
      (t) => {
        const top = t < 1.75 ? !up : up
        if (top) krit.hide()
        const pt = top ? r : q,
          y = top ? 23 : 1.25,
          k = top ? -1 : 1
        const u = ramp(0, 1.72, t),
          v = ramp(1.78, 3.44, t)
        const door = t < 1.75 ? 1 - ramp(0.96, 1.69, t) : ramp(1.76, 2.31, t)
        world.setDoor(top, door)
        const travel = t < 1.75 ? 0.68 - 2.3 * ramp(0.06, 1.13, t) : -1.57 + 2.31 * ramp(2.04, 3.49, t)
        const walk =
          t < 1.75 ? ramp(0.04, 0.22, t) * ramp(1.22, 0.96, t) : ramp(1.99, 2.37, t) * ramp(3.51, 3.2, t)
        mochi.place(
          t,
          pt.x,
          pt.z + k * travel,
          up ? PI : 0,
          walk > 0.02 ? 'guide' : 'listen',
          2.01 * walk,
          y + 0.064
        )
        if (t < 1.74)
          shot(
            u,
            0,
            1,
            [pt.x - 0.9, y + 1.16, pt.z + 3.44 * k, pt.x, y + 0.61, pt.z, 41],
            [pt.x - 0.49, y + 1.3, pt.z + 2.81 * k, pt.x, y + 3.78, pt.z - k, 37]
          )
        else
          shot(
            v,
            0,
            1,
            [pt.x + 0.38, y + 1.4, pt.z + 2.5 * k, pt.x, y + 3.71, pt.z - k, 37],
            [pt.x + 1.26, y + 0.82, pt.z + 2.91 * k, pt.x, y + 0.58, pt.z, 39]
          )
      },
      () => {
        world.setDoor(!up, 0)
        world.setDoor(up, 1)
        s.ride(up)
        g.fx('door')
      },
      false,
      () => false
    )
  }
  function radio() {
    g.score('quiet')
    roll(
      'radio',
      4.98,
      null,
      [
        [0.25, 'Dr. Fah|This is Fah. Radio check. Anyone there?', 'static'],
        [2.98, 'Dr. Fah|Two clicks if you’re there.', 'double'],
      ],
      (t, now) => {
        const reach = ramp(0.43, 1.25, t) * ramp(2.42, 1.76, t)
        const back = ramp(1.34, 2.18, t)
        mochi.place(
          now,
          -7.49,
          -82.65 - 0.447 * reach + 0.51 * back,
          PI + 0.91 * ramp(1.77, 3.45, t),
          t < 2.2 ? 'listen' : 'idle',
          back > 0.01 && back < 1 ? 0.34 : 0,
          23 + 0.232 * reach
        )
        mochi.root.rotation.order = 'YXZ'
        mochi.root.rotation.x = -0.47 * reach
        mochi.shade.position.y = 23.026
        krit.hide()
        const q = world.radio
        q.visible = t < 1.53
        fx.radio.visible = !q.visible
        // Plant the handle at the bite point through the pickup. The head
        // keeps tracking, while the shoulders follow the last centimetres.
        const grip = ramp(1.25, 1.53, t)
        const bite = fx.radio.getWorldPosition(new V())
        const anchor = at.set(-7.52, 24.063, -83.516)
        const guide = anchor.clone()
        guide.z += 0.57 * back
        guide.y += 0.091 * ramp(1.25, 1.59, t)
        mochi.root.position.addScaledVector(guide.sub(bite), ramp(0.88, 1.25, t) * ramp(2.13, 1.62, t))
        q.position.lerpVectors(anchor, fx.radio.getWorldPosition(bite), grip)
        q.quaternion.setFromAxisAngle(up, -0.35).slerp(fx.radio.getWorldQuaternion(grab), grip)
        if (t < 0.939)
          shot(
            t,
            0,
            0.939,
            [-7.873, 24.13, -82.92, -7.55, 23.972, -83.49, 38],
            [-7.842, 24.113, -82.993, -7.54, 23.975, -83.485, 39]
          )
        else
          shot(
            t,
            0.939,
            4.98,
            [-9.23, 24.24, -82.79, -7.48, 23.91, -82.99, 41],
            [-9.15, 23.69, -81.12, -7.78, 23.51, -82.36, 38]
          )
      },
      () => {
        mochi.root.rotation.x = 0
        g.fx('whistle', -0.54)
        cam.focus()
      },
      false,
      () => false
    )
  }
  function link() {
    g.score('home')
    let train
    roll(
      'train',
      23.45,
      null,
      [
        [0.66, 'Krit|Fah. I found your guidebook.'],
        [1.56, null, 'double'],
        [2.66, 'Dr. Fah|You’re still you. We have time. Come to Siriraj.'],
        [6.24, 'Dr. Fah|Bring the sealed sample. It could help the others.', 'radio'],
        [9.34, 'Krit|He’s got it. We’ll take the last train.', 'lead'],
        [11.94, '', 'rail'],
        [12.76, 'Krit|Tell me when we pass the park.'],
        [14.43, null, 'rail'],
        [16.92, '', 'rail'],
        [17.34, null, 'bark'],
        [18.36, 'Krit|Still there, then.'],
        [19.41, null, 'rail'],
        [20.34, 'Krit|Sunday. You, me and that muddy ball.', 'wag'],
        [21.9, null, 'rail'],
      ],
      (t, now) => {
        if (t >= 11.93) {
          train ??= lastTrain(view, g.options.reduced)
          return train(t - 11.93, now)
        }
        const lift = ramp(0.82, 1.64, t),
          lower = ramp(6.68, 8.26, t)
        const settle = ramp(1.12, 2.32, t),
          clip = ramp(8.46, 9.23, t)
        mochi.place(
          now,
          -5.73 + 0.097 * settle - 0.17 * clip,
          10.716 + 0.105 * settle - 0.446 * clip,
          -2.743 + 0.38 * clip,
          t < 2.16 ? 'listen' : 'wag',
          0,
          1.25
        )
        onBench(now)
        krit.head.rotation.y += lift * 0.19
        krit.head.rotation.x -= lift * 0.26 - lower * 0.27
        krit.radio.visible = t >= 8.27
        const contact = mochi.mouth.getWorldPosition(at)
        contact.x += 0.059
        contact.y += 0.019
        contact.z += 0.026
        contact.lerp(new V(-6.052, 2.327 + 0.012 * sin(now * 4), 10.059), lift)
        contact.lerp(krit.radio.getWorldPosition(new V()), lower)
        if (t < 8.3) krit.touch(contact, ramp(0, 0.75, t))
        else krit.touch(mochi.harness.getWorldPosition(at), ramp(8.3, 9.15, t))
        fx.radio.visible = t < 0.81
        const unit = world.radio
        unit.visible = t >= 0.81 && t < 8.27
        if (unit.visible) {
          unit.position.copy(fx.radio.getWorldPosition(at))
          const held = krit.hand.getWorldPosition(new V())
          held.y -= 0.117
          unit.position.lerp(held, ramp(0.81, 1.03, t))
          unit.quaternion
            .copy(fx.radio.getWorldQuaternion(grab))
            .slerp(new T.Quaternion().setFromAxisAngle(up, 0.15), ramp(0.81, 1.66, t))
          unit.scale.setScalar(1.04 - 0.61 * ramp(7.73, 8.27, t))
        }
        if (t < 2.32)
          shot(
            t,
            0,
            2.32,
            [-4.15, 2.163, 10.27, -6.031, 2.078, 10.065, 39],
            [-4.47, 2.311, 10.37, -6.087, 2.176, 10.055, 43]
          )
        else if (t < 8.15)
          shot(
            t,
            2.32,
            8.15,
            [-4.37, 2.63, 12.24, -6.06, 2.101, 10.13, 38],
            [-4.23, 2.504, 11.93, -6.04, 2.071, 10.168, 39]
          )
        else if (t < 9.93)
          shot(
            t,
            8.15,
            9.93,
            [-4.46, 2.079, 11.34, -5.96, 1.99, 10.22, 39],
            [-4.51, 2.138, 11.33, -5.96, 1.987, 10.217, 38]
          )
        else {
          world.train.position.z = -19 + (t - 9.93) * 9.14
          shot(
            t,
            9.93,
            11.93,
            [-4.92, 6.81, 22.24, -2.17, 9.71, 36, 43],
            [-2.56, 7.46, 22.14, 4.71, 10.34, 36, 45]
          )
        }
        return t > 9.07
      },
      () => g.enter('siam'),
      true,
      () => false
    )
  }
  function arriveSiam() {
    g.score('quiet')
    roll(
      'siam',
      11.71,
      ['02    /    SIAM PARAGON', 'Red light'],
      [
        [0.09, 'Train PA|All passengers, please leave the train.', 'static'],
        [3.79, '', 'can'],
        [4.89, '', 'growl'],
        [5.53, 'Krit|They follow sound. Use the red flare.', 'click'],
        [8.54, 'Krit|When they turn, we run.'],
      ],
      (t) => {
        if (t < 3.45) {
          world.rail.position.z = 24.1 - ramp(-1, 3.44, t) * 7.7
          shot(t, 0, 3.44, [-9.29, 15.87, 22, -15, 9.12, 6, 47], [-9.3, 11.52, 19.14, -15, 8.61, 2.22, 49])
        } else if (t < 6.03) {
          const f = ramp(3.52, 5.37, t)
          s.canCue = ramp(4.07, 4.62, t)
          world.can.position.x = -1.14 + 1.77 * f
          world.can.rotation.y = 10 * f
          shot(
            t,
            3.5,
            6.05,
            [0.39, 0.21, 19.54, -1, 0.56, 17.86, 40],
            [1.1, 0.82, 20.16, 0.25, 1.34, 17.31, 37]
          )
        } else if (t < 8.02) {
          shot(
            t,
            6.03,
            8.02,
            [-9.29, 2.054, 22.31, -9.85, 2.019, 20.28, 49],
            [-7.88, 1.74, 23.53, -9.68, 1.91, 20.28, 47]
          )
        } else
          shot(
            t,
            8.02,
            11.71,
            [1.65, 3.66, 27.12, -1.37, 4.98, -5.01, 63],
            [0.34, 2.22, 32.71, 0.16, 1.87, 16.3, 62]
          )
      },
      () => {
        s.canCue = 0
        score()
      }
    )
  }
  function arriveChinatown() {
    score()
    roll(
      'video',
      8.56,
      ['03    /    YAOWARAT', 'One more take'],
      [
        [0.2, '', 'glass'],
        [2.38, 'Krit|I know that song. My sister plays it in the car.'],
        [4.92, '', 'horn'],
        [5.27, 'Krit|They think it’s part of the video!', 'sirens'],
      ],
      (t) => {
        if (t < 2.16)
          shot(t, 0, 2.16, [-2.1, 1.42, 10.44, -6.08, 1.3, 6.28, 57], [-0.34, 1.18, 11.39, -5.1, 1.25, 6.1, 53])
        else if (t < 4.88)
          shot(t, 2.16, 4.88, [-0.86, 1.41, 0.8, 0, 1.66, -8.22, 62], [1.09, 0.78, -4.74, 0, 0.94, -8.32, 46])
        else if (t < 7.42)
          shot(t, 4.88, 7.42, [1.56, 0.48, -5.87, 0, 0.91, -8.32, 46], [-0.92, 1.22, -6.32, 0, 1.16, -8.32, 43])
        else shot(t, 7.42, 8.56, [1.38, 1.2, 11.9, 3.45, 1.3, 8, 46], [0.19, 1.76, 13.6, 3.56, 1.17, 7.51, 54])
      }
    )
  }

  function arriveField() {
    score()
    roll(
      'crow',
      8.34,
      ['04    /    SANAM LUANG', 'The answering call'],
      [
        [0.3, 'Dao|The pier’s past the field. I’ll get the others.', 'motor'],
        [2.81, '', 'crow'],
        [3.61, 'Krit|That crow. Muay Kai?'],
        [6.16, 'Krit|He’s coming for the sound.', 'bell'],
      ],
      (t, now) => {
        const b = s.boss
        world.yak.draw(b, now, t > 5 ? 'brace' : 'circle', t - 5)
        if (t < 3.16)
          shot(t, 0, 3.16, [11.2, 6.83, 19.36, 0, 6, -17, 55], [2.25, 2.03, 12.94, 0, 3.1, -6.38, 53])
        else if (t < 6.12)
          shot(t, 3.16, 6.12, [-4.36, 0.48, 0.58, 0, 2.87, -4.61, 46], [-1.73, 2.09, -1.51, 0, 3.42, -4.59, 42])
        else
          shot(
            t,
            6.12,
            8.35,
            [3.8, 1.32, 9.86, 6.09, 1.58, 7.31, 51],
            [3.18, 1.87, 11.68, 4.68, 1.35, 7.17, 43]
          )
      },
      () => {
        s.info('Get close to a gold bell', 4)
        score()
      },
      false
    )
  }
  function shield() {
    g.score('silence')
    const b = s.boss,
      p = s.player,
      k = s.krit
    const hit = { x: b.x, z: b.z, a: b.a }
    Object.assign(p, { x: 0, z: 7.91, a: PI, speed: 0, vx: 0, vz: 0 })
    Object.assign(k, { x: -0.28, z: 6.69, a: PI })
    Object.assign(b, { x: 0.17, z: 2.27, a: 0, speed: 0 })
    roll(
      'shield',
      9.31,
      null,
      [
        [0.08, '', 'thump'],
        [1.38, 'Krit|Mochi!', 'breath'],
        [3.34, 'Krit|Get behind me.'],
        [5.36, '', 'whimper'],
        [6.89, 'Krit|I’m right here.', 'pendant'],
      ],
      (t, now) => {
        $('red').style.opacity = g.options.reduced ? 0.13 : 0.13 + 0.18 * ramp(0, 1.17, t) * ramp(9.31, 5, t)
        if (t < 1.34) {
          world.yak.draw(hit, now, 'charge', t)
          shot(
            t,
            0,
            1.35,
            [hit.x - 4.89, 1.18, hit.z + 4.86, hit.x, 2.72, hit.z, 47],
            [hit.x - 2.38, 0.87, hit.z + 3.62, hit.x, 3.22, hit.z, 51]
          )
        } else {
          const f = ramp(1.44, 3.31, t)
          const over = ramp(4.28, 6.69, t)
          mochi.place(now, 0, 7.91, PI, 'fear')
          krit.place(
            now,
            -1.63 + f * 1.35,
            9.96 - 3.27 * f + 0.51 * over,
            PI - PI * over,
            t < 4.91 ? 'shield' : 'comfort',
            f < 1 ? 2.3 : 0
          )
          world.yak.draw(b, now, 'brace', 1)
          if (t > 5) krit.touch(mochi.amulet.localToWorld(at.set(0, -0.083, 0.055)), over)
          if (t < 5.19)
            shot(t, 1.34, 5.19, [4.45, 1.89, 10.18, 0, 1.23, 6.6, 52], [3.4, 1.22, 7.52, 0, 0.93, 6.56, 48])
          else
            shot(
              t,
              5.19,
              9.31,
              [1.44, 0.67, 6.53, -0.04, 0.59, 7.56, 42],
              [0.83, 0.39, 6.52, 0.01, 0.446, 7.43, 32]
            )
        }
      },
      () => {
        k.z = 7.07
        k.x = -0.31
        k.a = 0.31
        cam.focus(true)
        s.info('Touch the amulet', 12)
      },
      false,
      (t) => t < 1.34
    )
  }
  function pray() {
    s.krit.a = 0.21
    roll(
      'pray',
      2.97,
      null,
      [
        [0.09, '', 'pendant'],
        [1.31, '', 'pulse'],
        [2.18, '', 'echo'],
      ],
      (t, now) => {
        mochi.place(now, 0, 7.91, PI, 'sniff')
        krit.place(now, -0.31, 7.07, 0.21, 'comfort')
        krit.touch(mochi.head.localToWorld(at.set(0, 0.133, 0.02)), ramp(0, 0.88, t))
        fx.pendant.material.opacity = ramp(0.1, 1.58, t)
        shot(t, 0, 2.97, [0.74, 0.201, 6.83, 0.03, 0.312, 7.44, 32], [1.23, 0.53, 7.18, 0.01, 0.38, 7.64, 39])
      },
      () => {
        s.info('Call for help', 22)
      },
      false,
      () => false
    )
  }
  function keepers() {
    const b = s.boss
    g.score('keepers')
    roll(
      'gate',
      11.28,
      null,
      [
        [0.04, '', 'bark'],
        [1.61, '', 'echo'],
        [1.83, null, 'palaceDoor'],
        [2.55, '', 'chorus'],
        [4.71, '', 'gong'],
        [6.69, 'Krit|How many of you are there?', 'chorus'],
        [9.6, 'Krit|Go on, officer.', 'lead'],
      ],
      (t, now) => {
        world.gate(ramp(1.58, 2.84, t), now)
        world.pack.draw(t, 'arrival', now)
        const f = ramp(1.39, 3.77, t)
        world.yak.draw({ ...b, a: f * PI }, now, 'circle', t)
        mochi.place(now, 0, 7.91, PI, t < 0.57 || t > 9.93 ? 'bark' : 'listen')
        krit.place(now, -0.43, 7.05, 0.34, 'pet')
        if (t < 1.78)
          shot(t, 0, 1.78, [0.82, 0.59, 6.71, 0.04, 0.57, 7.73, 37], [1.32, 0.37, 6.85, 0.03, 0.67, 7.86, 42])
        else if (t < 4.04)
          shot(t, 1.78, 4.04, [0.12, 1.32, -12.32, 0, 4.54, -25, 58], [0.38, 0.44, -12.78, 0, 1.27, -19, 50])
        else if (t < 7.57)
          shot(t, 4.04, 7.57, [-8, 0.46, -6, 0, 1.11, -14.2, 57], [-6.27, 0.71, 1.44, 0.1, 1.23, -6.01, 53])
        else if (t < 9.67)
          shot(t, 7.57, 9.67, [10, 5.13, 5.36, 0, 2.56, -2.43, 61], [6.45, 3.24, 4.23, 0, 2.64, -5.61, 67])
        else shot(t, 9.67, 11.28, [0.66, 0.41, 6.83, 0, 0.69, 7.68, 35], [0.38, 0.44, 6.96, 0, 0.69, 7.69, 36])
      },
      () => {
        s.awaken()
        s.info('Dodge first. Call on gold.', 3)
        world.pack.hide()
      },
      false,
      () => false
    )
  }
  function fallen() {
    const b = s.boss,
      p = s.player
    g.score('home')
    roll(
      'victory',
      7.73,
      null,
      [
        [0.05, '', 'thump'],
        [1.26, '', 'echo'],
        [3.25, '', 'sniff'],
        [4.29, '', 'yip'],
        [5.96, 'Krit|Mochi?', 'whistle'],
      ],
      (t, now) => {
        world.gate(ramp(7.27, 5.42, t), now)
        world.pack.draw(t, 'leave', now)
        world.yak.draw(b, now, 'fallen', t)
        if (t < 2.56)
          shot(
            t,
            0,
            2.56,
            [b.x - 6.67, 0.94, b.z + 4.21, b.x, 2.48, b.z, 51],
            [b.x - 7.76, 0.69, b.z + 3.64, b.x, 0.61, b.z + 1.25, 48]
          )
        else if (t < 5.21) {
          mochi.place(now, p.x, p.z, 1.98, 'wag')
          shot(
            t,
            2.56,
            5.21,
            [p.x + 2.1, 0.84, p.z + 2.47, p.x + 0.53, 0.65, p.z - 0.29, 43],
            [p.x + 1.27, 0.69, p.z + 2.03, p.x + 0.63, 0.56, p.z - 0.51, 42]
          )
        } else
          shot(
            t,
            5.21,
            7.73,
            [-2.93, 1.57, 12.11, -1.2, 0.95, 14.98, 47],
            [-2.27, 1.21, 12.63, -1.2, 0.94, 14.94, 44]
          )
      },
      () => {
        world.pack.hide()
        cam.focus(true)
        s.sense = 8.36
      },
      false,
      (t) => t < 2.56 || t >= 5.21
    )
  }
  function reunion() {
    const k = s.krit
    roll(
      'reunion',
      6.17,
      null,
      [
        [0.23, 'Krit|I heard you coming back.', 'wag'],
        [3.21, 'Krit|All those dogs. I still knew your feet.', 'lead'],
      ],
      (t, now) => {
        world.yak.draw(s.boss, t, 'fallen', 4)
        const f = ramp(0, 1.73, t)
        mochi.place(now, k.x + 0.32, k.z - 1.65 + 0.84 * f, -0.28, 'wag', f < 1 ? 0.56 : 0)
        krit.place(now, k.x, k.z, 2.7, 'comfort')
        krit.touch(
          mochi.head.localToWorld(at.set(0, 0.132, -0.076 + 0.04 * sin(t * 7.11))),
          ramp(0.31, 1.76, t)
        )
        shot(
          t,
          0,
          6.17,
          [1.07, 1.24, 12.72, -0.91, 0.79, 14.51, 42],
          [0.61, 0.74, 13.73, -0.93, 0.74, 14.61, 36]
        )
        return t > 3.34
      },
      () => g.enter('river', g.demo ? { saved: 2 } : {}),
      false,
      () => false
    )
  }
  function on(type, value) {
    switch (type) {
      case 'ramp':
        g.say('Dispatch|Cloud 11. Follow the yellow path.', 3.24)
        break
      case 'puppy':
        g.fx('yip')
        g.say('Krit|That little bark. Let’s call you Mali.', 4.38)
        break
      case 'exit':
        if (id === 'motorway') {
          g.enter('cloud')
          break
        }
        g.score('quiet')
        roll(
          'buckle',
          5.62,
          null,
          g.presenter
            ? [[0.03, '', 'breath']]
            : [
                [0.03, 'Krit|I could hear every one of them.', 'breath'],
                [2.78, 'Krit|Then I heard your little buckle.'],
              ],
          (t, now) => {
            mochi.place(now, 1.84, -34, 1.2, 'listen')
            krit.place(now, 2.62, -33.71, -1.97, 'pet')
            shot(
              t,
              0,
              5.62,
              [3.51, 1.59, -31.08, 2.4, 1.06, -33.62, 46],
              [3.01, 1.37, -31.72, 2.36, 1.02, -33.84, 38]
            )
          },
          () => g.enter('yaowarat'),
          true,
          () => false
        )
        break
      case 'unlink':
        unlink()
        break
      case 'shop':
        g.say('Krit|Two red flares. Keep them close.')
        break
      case 'lift':
        lift(value)
        break
      case 'garden':
        if (!s.story.shop) g.say('Krit|Check the counter for emergency supplies.')
        break
      case 'radio':
        radio()
        break
      case 'link':
        link()
        break
      case 'rescueGold':
        g.say('Vendor|He dropped the gold! Good boy!', 2.58)
        break
      case 'theft':
        g.say('Dao|My key! Check the dashcam. It’s the red one!', 4.27)
        break
      case 'footage':
        g.enter('memory', { yaowarat: true })
        break
      case 'bell':
        if (s.bells < s.need) g.say('Krit|That stopped him. Find another one.')
        break
      case 'shield':
        shield()
        break
      case 'pray':
        pray()
        break
      case 'keepers':
        keepers()
        break
      case 'fallen':
        fallen()
        break
      case 'reunion':
        reunion()
        break
    }
  }
  function start() {
    score()
    if (g.retry || (s.phase !== 'start' && id === 'cloud') || s.phase === 'pack') return
    if (id === 'motorway') highway()
    if (id === 'cloud') arriveCloud()
    if (id === 'siam') arriveSiam()
    if (id === 'yaowarat') arriveChinatown()
    if (id === 'field') arriveField()
  }
  return { start, on }
}
