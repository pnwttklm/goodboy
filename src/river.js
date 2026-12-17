import { launch, brief, action, flow, destination, docking, grabRange } from './flood.js'
import { chapterUI, canalMap, riverHUD } from './river-ui.js'
import { clamp, sin, cos, angle, dist } from './sim.js'
import { movement, angleTo } from './lanes.js'
import { createRiver } from './river-view.js'
import { ramp, PI, mix } from './math.js'
import { $, hide, touch } from './ui.js'
export function riverScene(g, data) {
  let yaw = 0,
    pitch = 0,
    auto = null,
    stamp = 0,
    notice = 0,
    lastMap = -1,
    lost = false,
    blackTime = 0,
    end = 0
  const view = createRiver(),
    s = launch(emit, { hasMali: g.story.puppy, hasStory: true, ...data })
  function emit(kind, words, secs) {
    if (kind === 'say') {
      notice = stamp + (secs || 3.4)
      g.say(words, secs || 3.4)
      return
    }
    if (kind === 'checkpoint') {
      g.remember('river', s.lastCheck)
      return
    }
    if (kind === 'win') {
      end = stamp
      g.score('home')
      return
    }
    let pan = 0
    if (words && typeof words === 'object') {
      const d = Math.max(0.05, dist(words, s.player))
      pan = clamp((((words.x - s.player.x) * cos(yaw) + (words.z - s.player.z) * sin(yaw)) / d) * 1.4, -1, 1)
    }
    g.fx(kind, pan)
  }
  function setup() {
    chapterUI(true)
    hide('listen')
    for (let id of ['sense', 'dash', 'bark', 'pawkey']) hide(id, false)
    g.score('river')
    brief(s)
    g.fx('splash')
    s.inFilm = false
    s.shot = null
    s.swell = s.fall = 0
    s.phaseTime = 0
  }
  function overboard() {
    lost = true
    s.inFilm = true
    g.score('chase')
    g.sequence(
      'overboard',
      6.77,
      null,
      [
        [0.05, 'Krit|Steady, officer. Almost there.'],
        [2.79, 'Lek|Hold on!', 'thunder'],
        [3.96, null, 'splash'],
        [4.98, 'Noi|He’s overboard!', 'breath'],
      ],
      (t, dt) => {
        const b = s.boat
        s.swell =
          (g.options.reduced ? 0.25 : 1) * Math.sin((t - 2.41) * 4) * ramp(2.5, 2.86, t) * ramp(5.88, 3.7, t)
        s.fall = ramp(3.16, 4.61, t)
        s.shot =
          t < 3.11
            ? [b.x + 3.46, 1.71, b.z - 4.78, b.x, 1.28, b.z - 1.63, 43]
            : [
                b.x + 5.33,
                mix(1.82, 0.49, ramp(3.2, 5.63, t)),
                b.z - 3.5,
                b.x + 1.16,
                1.54 - s.fall * 0.96,
                b.z - 1.37,
                44,
              ]
        view.draw(s, dt, 0, 0)
      },
      () => {
        g.fx('whistle', -0.77)
        g.dark('Two short notes. Somewhere to your left.', touch() ? 'Answer Krit' : 'E · Answer Krit', () => {
          g.fx('bark')
          yaw = pitch = 0
          auto = null
          setup()
          g.score('quiet')
          g.say('Krit|Mochi! Over here!', 3.8)
        })
      }
    )
  }
  function endFilm() {
    g.story.assists = s.assists
    g.story.bumps += s.hits
    g.story.maliHelped = s.maliHelped
    g.sequence(
      'family',
      11.65,
      null,
      [
        [0, 'Krit|You’re shaking. Come here.', 'breath'],
        [3.66, 'Lek|They let police dogs inside the hospital?'],
        [7.12, 'Krit|He’s family.', 'wag'],
        [9.85, 'Dr. Fah|Siriraj east gate. I’m waiting.', 'radio'],
      ],
      (t, dt) => {
        const b = s.boat,
          u = ramp(0, 8.8, t)
        s.shot = [b.x + mix(3.2, 1.77, u), 1.83, b.z - 4.37, b.x, 1.42, b.z - 1.94, 39]
        view.draw(s, dt, 0, 0)
      },
      () => g.enter('arrival')
    )
  }
  function update(dt, m) {
    s.relaxed = g.options.relaxed
    stamp += dt
    if (s.aim) {
      auto = angleTo(s.player, destination(s))
      pitch = 0
      s.aim = false
    }
    if (auto !== null) {
      let d = angle(yaw, auto)
      yaw += d * Math.min(1, dt * 7.5)
      if (Math.abs(d) < 0.014) auto = null
    }
    if (docking(s)) {
      yaw = 0
      pitch = 0
      auto = null
    } else yaw += m.turn * dt * 2.05
    const [x, z] = movement(m, yaw)
    for (let t = dt; t > 0.00001; t -= 1 / 60) flow(s, Math.min(t, 1 / 60), x, z)
    if (s.saved === 2 && s.phase === 'find' && !lost) {
      overboard()
      return
    }
    g.ambience(dt, s.player.speed, s.closeCall * 0.5)
    view.draw(s, dt, yaw, pitch)
    riverHUD(s, view, yaw, touch(), stamp, notice, !!g.presenter)
    if (stamp - lastMap > 0.1) {
      canalMap(s, yaw)
      lastMap = stamp
    }
    if (s.saved === 2 && s.phase === 'find' && !grabRange(s)) {
      const d = angle(yaw, angleTo(s.player, s.person))
      const dir = [
        'ahead',
        'ahead right',
        'right',
        'behind right',
        'behind',
        'behind left',
        'left',
        'ahead left',
      ][(Math.round((d * 4) / PI) + 8) % 8]
      hide('hear', false)
      $('bearing').textContent = 'Krit’s whistle · ' + dir
      $('hear').style.opacity = String(0.75 + 0.25 * cos(4 * s.t))
      $('stage').classList.toggle('storm', !s.listening)
    } else {
      hide('hear')
      $('hear').style.opacity = ''
      $('stage').classList.remove('storm')
    }
    if (s.finish && stamp - end > 1.76) endFilm()
    if (s.fallen)
      g.fail(
        'Back to the boat',
        'The current is strong. Use Bark near floating debris, or Dash through it. Your last rescue is safe.'
      )
  }
  function start() {
    if (s.saved === 2) {
      overboard()
      return
    }
    if (s.saved > 0 || g.retry) {
      setup()
      return
    }
    s.inFilm = true
    g.score('river')
    g.film(
      9.6,
      ['05    /    CHAO PHRAYA', 'High water'],
      [
        [0, null, 'boat'],
        [2.21, 'Krit|Wait. Someone’s calling.', 'call'],
        [4.21, 'Krit|Two people in the water. I can pull the line.'],
        [7.42, 'Krit|You swim. I’ll whistle.', 'whistle'],
      ],
      (t, dt) => {
        let b = s.boat,
          u = ramp(0, 4.74, t)
        s.shot =
          t < 5
            ? [b.x + 7.58 - 3 * u, 3.31 - u, b.z + 5.22, b.x + 1, 0.94, b.z - 3.33, 57]
            : [b.x + 2.8, 1.7, b.z - 4.44, b.x, 1.48, b.z - 1.62, 41]
        view.draw(s, dt, 0, 0)
      },
      setup
    )
  }
  return {
    s,
    view,
    start,
    update,
    action: (k) => action(s, k),
    black(dt) {
      blackTime += dt
      if (blackTime > 2.66) {
        g.fx('whistle', -0.76)
        blackTime = 0
      }
    },
    focus() {
      s.aim = true
    },
    drag(dx, dy) {
      if (!docking(s)) {
        auto = null
        yaw -= dx * 0.0066
        pitch = clamp(pitch - dy * 0.006, -0.69, 2.12)
      }
    },
    map: () => canalMap(s, yaw, true),
    mapKey: '<p>The gold boat takes survivors. Orange shapes drift with the current.</p>',
    help: '<p><b>R</b> Swim towards the marker, or steer yourself with WASD. Press R beside a life ring to grab it.</p><p><b>E</b> Bark to scatter debris. Answer Krit when the meter turns green to get pulled in. If you miss, he’ll whistle again.</p><p><b>F</b> Listen to slow the current and turn toward the target. <b>Shift</b> Dash through a gap. Each rescue is a checkpoint.</p>',
  }
}
