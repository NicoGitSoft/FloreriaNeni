// Private Cloud gateway for Astro preview and Medusa on a single origin.
import http from 'node:http'

const origin = new URL(process.env.MEDUSA_BACKEND_URL)
const backend = /^\/(health|store|app|admin|auth|static)(\/|$)/

http.createServer((req, res) => {
  if (req.headers.origin && req.headers.origin !== origin.origin) {
    return res.writeHead(403).end()
  }
  const path = new URL(req.url, origin).pathname
  const port = backend.test(path) ? 9000 : 4321
  const headers = { ...req.headers, host: 'localhost:' + port }
  if (port === 4321) {
    delete headers.cookie
    delete headers.authorization
  }
  const upstream = http.request({
    hostname: '127.0.0.1', port, path: req.url, method: req.method, headers,
  }, response => {
    res.writeHead(response.statusCode, response.headers)
    response.pipe(res)
  })
  upstream.on('error', () => res.writeHead(502).end())
  req.pipe(upstream)
}).listen(3000, '0.0.0.0')
