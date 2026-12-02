import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, sep, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../dist', import.meta.url))
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.otf': 'font/otf' }
const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    const file = resolve(root, `.${path === '/' ? '/index.html' : path}`)
    if (!file.startsWith(root + sep)) {
      response.writeHead(403).end('Forbidden')
      return
    }
    const body = await readFile(file)
    response.writeHead(200, {
      'Content-Type': file.includes(`${sep}source${sep}`) ? 'text/plain; charset=utf-8' : `${types[extname(file)] || 'text/plain'}; charset=utf-8`,
      'Cache-Control': 'no-store'
    }).end(body)
  } catch {
    response.writeHead(404).end('Not found')
  }
})
server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () => {
  console.log(`Unmute exhibit: http://127.0.0.1:${server.address().port}`)
})
