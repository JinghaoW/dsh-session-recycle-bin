/**
 * Host half of dsh-session-recycle-bin.
 *
 * Registers four authenticated same-origin JSON routes on the Harness web
 * server. The browser half calls them for the delete/restore/purge actions;
 * the actual work lives in lib/session-bin.js.
 */
import { SessionBin, BinError } from './lib/session-bin.js'

export const name = 'session-recycle-bin'
export const inject = ['webServer', 'workspaceRegistry', 'sessionPersistence']

const MAX_BODY_BYTES = 16 * 1024

const STATUS_BY_CODE = {
  'invalid-session-id': 400,
  'invalid-entry-id': 400,
  'unsafe-path': 409,
  'unsupported-storage': 409,
  'bad-request': 400,
  'not-found': 404,
  'entry-not-found': 404,
  'already-in-bin': 409,
  'target-exists': 409,
  'still-running': 409,
  'unavailable': 503,
}

function sendJson(res, status, payload) {
  try {
    const body = JSON.stringify(payload)
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    })
    res.end(body)
  } catch {
    // The connection closed before the response was written.
  }
}

function readJsonBody(req) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = []
    let size = 0
    let finished = false
    req.on('data', (chunk) => {
      if (finished) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        finished = true
        rejectBody(new BinError('bad-request', '请求体过大'))
        req.resume()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (finished) return
      finished = true
      const text = Buffer.concat(chunks).toString('utf8').trim()
      if (text === '') return resolveBody({})
      try {
        const value = JSON.parse(text)
        if (value === null || typeof value !== 'object' || Array.isArray(value)) {
          return rejectBody(new BinError('bad-request', '请求体必须是 JSON 对象'))
        }
        resolveBody(value)
      } catch {
        rejectBody(new BinError('bad-request', '请求体不是合法的 JSON'))
      }
    })
    req.on('error', () => {
      if (finished) return
      finished = true
      rejectBody(new BinError('bad-request', '读取请求体失败'))
    })
  })
}

/** Origin must match Host when a browser sends Origin; absent Origin is allowed (same-origin GET / Electron IPC). */
function originAllowed(req) {
  const origin = req.headers.origin
  if (typeof origin !== 'string' || origin === '') return true
  const host = req.headers.host
  if (typeof host !== 'string' || host === '') return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

function makeHandler(method, run) {
  return async (req, res) => {
    try {
      if (req.method !== method) {
        res.setHeader('allow', method)
        return sendJson(res, 405, { ok: false, error: { code: 'method-not-allowed', message: `仅支持 ${method}` } })
      }
      if (!originAllowed(req)) {
        return sendJson(res, 403, { ok: false, error: { code: 'forbidden', message: '跨源请求被拒绝' } })
      }
      let body = {}
      if (method === 'POST') {
        if (req.headers['x-session-bin-request'] !== '1') {
          return sendJson(res, 403, { ok: false, error: { code: 'forbidden', message: '缺少请求标记' } })
        }
        const type = String(req.headers['content-type'] || '').toLowerCase()
        if (!type.startsWith('application/json')) {
          return sendJson(res, 415, { ok: false, error: { code: 'unsupported-media-type', message: '请求体必须是 application/json' } })
        }
        body = await readJsonBody(req)
      }
      const value = await run(body)
      sendJson(res, 200, { ok: true, value })
    } catch (error) {
      if (error instanceof BinError) {
        return sendJson(res, STATUS_BY_CODE[error.code] ?? 500, { ok: false, error: { code: error.code, message: error.message } })
      }
      sendJson(res, 500, { ok: false, error: { code: 'internal', message: error instanceof Error ? error.message : String(error) } })
    }
  }
}

export function apply(ctx, config = {}) {
  const logger = {
    warn: (message) => { try { ctx.logger?.warn?.(message) } catch { /* logging must not throw */ } },
    error: (message) => { try { ctx.logger?.error?.(message) } catch { /* logging must not throw */ } },
  }
  const bin = new SessionBin({ ctx, config, logger })

  ctx.effect(() => {
    bin.init().catch((error) => logger.warn(`session-recycle-bin: init failed: ${error instanceof Error ? error.message : String(error)}`))
  }, 'session-recycle-bin: init')

  const routes = [
    ['/session-bin/list', 'GET', async () => ({ entries: await bin.list() })],
    ['/session-bin/delete', 'POST', body => bin.remove(body.sessionId, {
      titleHint: body.title,
      wasPinned: typeof body.wasPinned === 'boolean' ? body.wasPinned : undefined,
      wasArchived: typeof body.wasArchived === 'boolean' ? body.wasArchived : undefined,
    })],
    ['/session-bin/restore', 'POST', body => bin.restore(body.entryId)],
    ['/session-bin/purge', 'POST', body => bin.purge(body.entryId)],
  ]
  for (const [path, method, run] of routes) {
    ctx.effect(
      () => ctx.webServer.register({ kind: 'exact', path, handler: makeHandler(method, run) }),
      `session-recycle-bin: ${path}`,
    )
  }
}
