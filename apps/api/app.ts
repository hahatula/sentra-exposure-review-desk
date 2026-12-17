import express from 'express'
import { randomUUID, createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import type Database from 'better-sqlite3'
import { z } from 'zod'
import {
  filters,
  organizations,
  policies,
  score,
  type Asset,
  type Diagnostics,
} from '../../packages/contracts'
import { benchmark } from './benchmark'
const joined =
  'FROM assets a JOIN owners o ON o.org=a.org AND o.id=a.owner JOIN exposures e ON e.asset=a.id'
const fields =
  'a.id,a.name,a.kind,a.provider,a.sensitivity,o.name owner,e.exposure,e.unmanaged'
const normalize = (row: Asset) => ({
  ...row,
  unmanaged: Boolean(row.unmanaged),
})
const invalid = (res: express.Response) =>
  res
    .status(400)
    .json({ error: 'Invalid request. Check filters and pagination.' })
export function createApi(db: Database.Database, url: string) {
  const app = express()
  let requests = 0,
    errors = 0,
    duration = 0
  const sessions = new Map<string, number>()
  const cache = new Map<number, Diagnostics['benchmark']>()
  app.disable('x-powered-by')
  app.get('/health', (_, res) =>
    res.json({ ok: !!db.prepare('SELECT id FROM assets LIMIT 1').get() }),
  )
  app.use(
    '/api',
    (req, res, next) => {
      const start = performance.now()
      res.set('Cache-Control', 'no-store')
      res.on('finish', () => {
        requests++
        duration += performance.now() - start
        if (res.statusCode >= 400) errors++
      })
      let key = req.headers.cookie?.match(
        /(?:^|; *)desk=([a-f0-9-]{36})(?:;|$)/,
      )?.[1]
      if (!key || !sessions.has(key)) {
        key = randomUUID()
        if (sessions.size >= 10000)
          sessions.delete(sessions.keys().next().value!)
        sessions.set(key, 0)
        res.cookie('desk', key, {
          httpOnly: true,
          sameSite: 'lax',
          secure: req.headers['x-forwarded-proto'] === 'https',
        })
      }
      res.locals.key = key
      res.locals.org = sessions.get(key)
      if (
        req.headers['x-organization'] !== undefined &&
        req.headers['x-organization'] !== String(res.locals.org)
      )
        return void res
          .status(409)
          .json({ error: 'Organization changed. Reload this page.' })
      next()
    },
    express.json({ limit: '2kb' }),
  )
  app.get('/api/session', (_, res) =>
    res.json({ org: res.locals.org, organizations }),
  )
  app.post('/api/session', (req, res) => {
    const parsed = z
      .strictObject({ org: z.union([z.literal(0), z.literal(1)]) })
      .safeParse(req.body)
    if (!parsed.success) return void invalid(res)
    sessions.set(res.locals.key, parsed.data.org)
    res.json({ org: parsed.data.org, organizations })
  })
  app.get(['/api/assets', '/api/summary'], (req, res) => {
    const parsed = filters.safeParse(req.query)
    if (!parsed.success) return void invalid(res)
    const { cursor, limit, policy, sort, q, ...choices } = parsed.data
    const column = policy === 'Balanced' ? 'a.balanced' : 'a.access'
    let where = joined + ' WHERE a.org=?'
    const params: (string | number)[] = [res.locals.org]
    for (const [key, field] of Object.entries({
      sensitivity: 'a.sensitivity',
      provider: 'a.provider',
      exposure: 'e.exposure',
      owner: 'o.name',
    })) {
      const value = choices[key as keyof typeof choices]
      if (value) {
        where += ' AND ' + field + '=?'
        params.push(value)
      }
    }
    if (q) {
      where += ' AND instr(a.name,lower(?))>0'
      params.push(q)
    }
    const scope = createHash('sha256')
      .update(JSON.stringify([where, params, column, sort, limit]))
      .digest('hex')
      .slice(0, 16)
    if (cursor !== undefined) {
      const parts = cursor.match(/^([a-f0-9]{16})\.(\d{1,3})\.([01]-\d{5})$/)
      if (!parts || parts[1] !== scope || +parts[2] > 100)
        return void invalid(res)
      if (req.path === '/api/assets') {
        where += ` AND (${column},a.id) ${sort === 'desc' ? '<' : '>'} (?,?)`
        params.push(+parts[2], parts[3])
      }
    }
    if (req.path === '/api/summary')
      return void res.json(
        db
          .prepare(
            `SELECT count(*) total,count(*) FILTER(WHERE ${column}>=85) critical,count(*) FILTER(WHERE exposure='Public') publicCount,count(*) FILTER(WHERE exposure='External') external ${where}`,
          )
          .get(...params),
      )
    const rows = db
      .prepare(
        `SELECT ${fields},${column} risk ${where} ORDER BY ${column} ${sort},a.id ${sort} LIMIT ?`,
      )
      .all(...params, limit + 1) as Asset[]
    const items = rows.slice(0, limit).map(normalize)
    const last = items.at(-1)
    res.json({
      items,
      next:
        rows.length > limit && last
          ? [scope, last.risk, last.id].join('.')
          : null,
    })
  })
  app.get(['/api/assets/:id', '/api/assets/:id/preview'], async (req, res) => {
    const parsed = z
      .strictObject({ policy: z.enum(policies).default('Balanced') })
      .safeParse(req.query)
    if (!parsed.success || !/^[01]-\d{5}$/.test(String(req.params.id)))
      return void invalid(res)
    const policy = parsed.data.policy
    const row = db
      .prepare(
        `SELECT ${fields},${policy === 'Balanced' ? 'balanced' : 'access'} risk ${joined} WHERE a.org=? AND a.id=?`,
      )
      .get(res.locals.org, req.params.id) as Asset | undefined
    if (!row) return void res.status(404).json({ error: 'Asset not found' })
    const asset = normalize(row)
    const { sensitivity, exposure, unmanaged } = asset
    const body = { sensitivity, exposure, unmanaged, policy }
    try {
      const response = await fetch(url + '/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(6000),
      })
      if (!response.ok) throw Error()
      const live = await response.json()
      if (!isDeepStrictEqual(live, score(body)) || asset.risk !== live.total)
        throw Error()
      res.json(req.path.endsWith('/preview') ? live : { asset, score: live })
    } catch {
      res
        .status(503)
        .json({
          error: 'Live scoring unavailable. The service may be waking up.',
        })
    }
  })
  app.get('/api/diagnostics', async (_, res) => {
    const org = res.locals.org
    let result = cache.get(org)
    if (!result || Date.now() - Date.parse(result.at) > 60000) {
      result = benchmark(db, org)
      cache.set(org, result)
    }
    let scorer = false
    try {
      const r = await fetch(url + '/health', {
        signal: AbortSignal.timeout(3000),
      })
      scorer = r.ok && (await r.json()).ok === true
    } catch {}
    res.json({
      requests,
      errors,
      averageMs: requests ? duration / requests : 0,
      scorer,
      benchmark: result,
    })
  })
  app.use('/api', (_, res) =>
    res.status(404).json({ error: 'Unknown endpoint' }),
  )
  app.use(express.static('apps/web/dist'))
  app.use(((err, _req, res, _next) => {
    if (err.status >= 400 && err.status < 500) return invalid(res)
    res.status(500).json({ error: 'Request failed' })
  }) as express.ErrorRequestHandler)
  return app
}
