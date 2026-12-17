import { build } from './build.mjs'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
const release = process.argv.includes('--release'),
  port = Number(process.env.PORT) || (release ? 4173 : 4188)
const server = createServer(async (req, res) => {
  if (!['/', '/index.html'].includes(req.url.split('?')[0])) {
    res.writeHead(404)
    res.end()
    return
  }
  try {
    const data = release ? await readFile('dist/index.html') : await build(true)
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(data)
  } catch (e) {
    console.error(e)
    res.writeHead(500, { 'Content-Type': 'text/plain' })
    res.end(e.message)
  }
})
server.listen(port, '127.0.0.1', () => console.log('Good Boy · http://127.0.0.1:' + port))
