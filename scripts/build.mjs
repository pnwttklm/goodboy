import { build as bundle } from 'esbuild'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { strToU8, zipSync, unzipSync } from 'fflate'

export async function build(dev = false) {
  const config = {
    bundle: true,
    minify: !dev,
    write: false,
    target: 'es2022',
    legalComments: 'inline',
    charset: 'utf8',
  }
  const [j, c, html, files] = await Promise.all([
    bundle({
      ...config,
      entryPoints: ['src/app.js'],
      format: 'iife',
      loader: { '.bin': 'base64', '.webp': 'dataurl' },
      define: { __DEV__: String(dev) },
    }),
    bundle({
      ...config,
      entryPoints: ['src/game.css'],
      loader: { '.png': 'dataurl', '.webp': 'dataurl', '.woff2': 'dataurl' },
    }),
    readFile('src/index.html', 'utf8'),
    readdir('src/assets'),
  ])
  const licenses = (
    await Promise.all(
      files
        .filter((f) => f.endsWith('-license.txt'))
        .map(async (f) => f + '\n' + (await readFile('src/assets/' + f, 'utf8')))
    )
  ).join('\n\n')
  return html
    .replace('<!--styles-->', () => '<style>' + c.outputFiles[0].text + '</style>')
    .replace(
      '<!--game-->',
      () =>
        '<script>' +
        j.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') +
        '</script>\n<!--\n' +
        licenses.replaceAll('-->', '-- >') +
        '\n-->'
    )
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await mkdir('dist', { recursive: true })
  await mkdir('release', { recursive: true })
  const data = strToU8(await build())
  await writeFile('dist/index.html', data)
  // Same offline game, with direct entry to the K9 pitch menu.
  await writeFile('release/Good-Boy-K9-Patrol.html',
    new TextDecoder().decode(data).replace('<body>', '<body data-start="patrol">'))
  const zip = zipSync({ 'index.html': [data, { mtime: new Date(2026, 11, 16) }] }, { level: 9 })
  if (Buffer.compare(unzipSync(zip)['index.html'], data)) throw Error('ZIP verification failed')
  await writeFile('release/Good-Boy.zip', zip)
  console.log(
    'dist/index.html · ' +
      (data.length / 1e6).toFixed(2) +
      ' MB   release/Good-Boy.zip · ' +
      (zip.length / 1e6).toFixed(2) +
      ' MB   verified'
  )
}
