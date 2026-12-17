// Optional sound design tool. These generated lines ship with the game.
// The model and speech tools are offline production dependencies only.
// See SUBMISSION.md for setup. Run from the project root.
import { createRequire } from 'node:module'
import { resolve, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { packVoice, unpackVoice } from '../src/patrol/codec.js'

const voiceDir = resolve(process.env.K9_STUDIO || 'qa/field/voice')
const require = createRequire(resolve(voiceDir, 'package.json'))
const kokoro = dirname(require.resolve('kokoro-js'))
const tensors = dirname(require.resolve('@huggingface/transformers'))
const { KokoroTTS } = await import(pathToFileURL(resolve(kokoro, 'kokoro.js')))
const { env } = await import(pathToFileURL(resolve(tensors, 'transformers.node.mjs')))
env.localModelPath = voiceDir + '/'
env.allowRemoteModels = false
const model = await KokoroTTS.from_pretrained('model', { dtype: 'fp32', device: 'cpu' })
// Pronunciation of the dog's name, with a long O followed by "chee".
model.tokenizer = new Proxy(model.tokenizer, {
  apply(t, self, [p, ...args]) {
    const phones = p.replaceAll('mˈɑːtʃaɪ', 'mˈoʊtʃi').replaceAll('saɪˈæm', 'sɪˈɑːm')
    return Reflect.apply(t, self, [phones, ...args])
  },
})
const mic = 'af_sarah',
  narrator = 'am_michael',
  handler = 'am_fenrir'
const lines = {
  red: ['Bomb threat! Watch the red suitcases.', 1.139],
  blue: ['Bomb threat! Watch the blue suitcases.', 1.139],
  yellow: ['Bomb threat! Watch the yellow suitcases.', 1.139],
  kid: ['A girl is missing! Find the star balloon!', 1.11],
  camera: ['Someone took my camera! Watch closely.', 1.085, handler],
  satchel: ['Someone took my satchel! Watch closely.', 1.085, handler],
  phone: ['Someone took my phone! Watch closely.', 1.085, handler],
  door: ['Thirty seconds till those doors close.', 1.1],
  look: ['Who just walked away?', 1.07],
  lead: ['Who took her hand?', 1.07],
  second: ['Now, who stepped in?', 1.105],
  face: ['Hat. Glasses. Strap. Shoes.', 1.065],
  lineup: ['Which one was it? Pick a number.', 1.085],
  run0: ['They’re heading for the exit!', 1.14],
  run1: ['They’re getting away!', 1.12],
  run2: ['I need that number, now!', 1.13],
  ten: ['Ten seconds!', 1.135],
  five: ['Five seconds!', 1.14],
  go: ['Now, Mochi!', 1.14, handler],
  chase: ['Run, Mochi! Run!', 1.11, handler],
  safe0: ['Gate clear.', 1.07],
  safe1: ['She’s safe!', 1.04],
  safe2: ['Got it!', 1.01, handler],
  out0: ['Evacuate the terminal!', 1.12],
  out1: ['We lost them.', 1.02],
  out2: ['Too late.', 1, handler],
  wrong: ['Wrong person!', 1.07],
  first: ['The case stays behind.', 1.075],
  star: ['She follows this person.', 1.04],
  help: ['This one stops them.', 1.07],
  memory: ['Look again. Do the details match?', 1.045],
  pet: ['Who’s a good boy, Mochi?', 1.015, handler],
}
const cut = {
  intro: ['You get one bark. Make it count.', 1.11, narrator],
  watch: ['Watch the crowd. Someone’s about to walk away.', 1.105, narrator],
  nose: ['You see what they see. But you can smell what they can’t.', 1.11, narrator],
  missing: ['A little girl. A gold balloon. Who took her hand?', 1.115, narrator],
  down: ['Get down there, Mochi!', 1.12, handler],
  replay: ['Did you catch it? Watch again.', 1.095, narrator],
  two: ['Two people. One took her. One stopped them.', 1.115, narrator],
  number: ['Five suspects. Four details. One thief.', 1.08, narrator],
  six: ['Six suspects. One thief.', 1.115, narrator],
  hurry: ['Hurry, Mochi!', 1.11, handler],
  fiveOnly: ['You’ve got five seconds. Remember the thief.', 1.12, narrator],
  last: ['Number four. No glasses. Black shoes.', 1.075, narrator],
  other: ['Number two.', 1.05, narrator],
  ending: ['To Mochi, Krit is the whole world.', 1.045, narrator],
  home: ['That’s my boy.', 0.96, handler],
  find: ['Mochi! Pick up the scent!', 1.115, handler],
  bag: ['The bag’s still there. Where’s the passenger?', 1.12, narrator],
  save: ['Stop them before they reach the gate.', 1.098],
  min: ['Her name’s Min. She was right here!', 1.11, handler],
  wait: ['Wait! Someone else was there.', 1.095, handler],
  anyone: ['They all look alike. Are you sure?', 1.07, handler],
  eyes: ['Look closer, Mochi.', 1.04, handler],
  boots: ['The shoes. Did you see the shoes?', 1.096, narrator],
  follow: ['Stay on that trail!', 1.145, handler],
  point: ['Who tried to save her?', 1.105, narrator],
  close: ['The exits are closing!', 1.16],
  instinct: ['Trust your nose.', 1.04, handler],
  show: ['Let’s see it again.', 1.1, narrator],
}
// The teaser has its own pack so updating a cut never changes the live game.
const story = {
  biscuit: ['Half a biscuit now. Half when we get home.', 0.99, handler],
  eyes: ['Mochi? I can’t see!', 0.94, handler],
  lead: ['He used to guide you. Now it’s your turn.', 0.99, 'af_heart'],
  flare: ['They follow sound! Use the red flare!', 1.11, handler],
  cry: ['Mochi!', 0.925, handler],
  far: ['How far would you go...', 0.95, 'af_heart'],
  world: ['To save your whole world?', 0.945, 'af_heart'],
}
function condition(samples) {
  let start = 0,
    end = samples.length - 1
  while (Math.abs(samples[start]) < 0.004 && start < end) start++
  while (Math.abs(samples[end]) < 0.004 && end > start) end--
  if (end - start < 1800) throw Error('Empty take')
  const data = samples.slice(Math.max(0, start - 800), end + 1210)
  let prev = 0,
    hp = 0,
    energy = 0
  for (let i = 0; i < data.length; i++) {
    hp = 0.981 * hp + data[i] - prev
    prev = data[i]
    data[i] = hp
    energy += hp * hp
  }
  const gain = 0.167 / Math.sqrt(energy / data.length)
  for (let i = 0; i < data.length; i++)
    data[i] = Math.tanh(data[i] * gain * 1.175) * 0.886 * Math.min(1, i / 260, (data.length - i) / 400)
  return data
}
const dir = voiceDir + '/takes/'
await mkdir(dir, { recursive: true })
const banks = process.argv.includes('--teaser')
  ? [['scripts/teaser.bin', story]]
  : [
      ['src/patrol/dispatch.bin', lines],
      ['scripts/narrator.bin', cut],
    ]
for (const [output, script] of banks) {
  const index = {}
  let len = 0,
    packets = []
  for (const [key, [words, speed = 1.075, voice = mic]] of Object.entries(script)) {
    const file =
      dir +
      key +
      '-' +
      createHash('sha1')
        .update(JSON.stringify([words, speed, voice]))
        .digest('hex')
        .slice(0, 8)
    let result
    try {
      result = await readFile(file + '.adpcm')
    } catch {
      const raw = await model.generate(words, { speed, voice })
      if (raw.sampling_rate !== 24000) throw Error('unexpected audio rate')
      const samples = condition(raw.audio)
      result = Buffer.from(packVoice(samples))
      await writeFile(file + '.adpcm', result)
      raw.audio = unpackVoice(result, new Float32Array(result.length * 2))
      await raw.save(dir + key + '.wav')
    }
    index[key] = [len, result.length, voice === mic ? 1 : voice === handler ? 2 : 0, words]
    packets.push(result)
    len += result.length
    console.log(key, (result.length / 12000).toFixed(3), words)
  }
  const metadata = Buffer.from(JSON.stringify(index))
  const header = Buffer.alloc(4)
  header.writeUInt32LE(metadata.length)
  await writeFile(output, Buffer.concat([header, metadata, ...packets]))
}
