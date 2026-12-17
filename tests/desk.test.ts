import { afterAll, expect, it } from 'vitest'
import request from 'supertest'
import { createScorer } from '../apps/scoring/app'
import { createApi } from '../apps/api/app'
import { seed } from '../apps/api/database'
import { options, policies, score, type Asset } from '../packages/contracts'
import type { AddressInfo } from 'node:net'
import { createHash } from 'node:crypto'
const db = seed()
const scorer = createScorer()
const server = scorer.listen(0)
const origin = 'http://127.0.0.1:' + (server.address() as AddressInfo).port
const app = createApi(db, origin)
afterAll(() => {
  db.close()
  server.close()
})
it('reproduces all rows and satisfies foreign keys and one exposure per asset', () => {
  const copy = seed()
  const digest = (source: typeof db) =>
    createHash('sha256').update(source.serialize()).digest('hex')
  expect(digest(db)).toEqual(digest(copy))
  copy.close()
  expect(db.pragma('foreign_key_check')).toEqual([])
  expect(
    db
      .prepare(
        'SELECT org,count(*) n FROM assets JOIN exposures ON id=asset GROUP BY org',
      )
      .all(),
  ).toEqual([
    { org: 0, n: 25000 },
    { org: 1, n: 25000 },
  ])
  expect(db.prepare('SELECT count(*) n FROM assets').get()).toEqual({
    n: 50000,
  })
})
it('sums every combination within bounds and matches both HTTP policies', async () => {
  for (const policy of policies)
    for (const exposure of options.exposure)
      for (const sensitivity of options.sensitivity)
        for (const unmanaged of [true, false]) {
          const body = { policy, exposure, sensitivity, unmanaged }
          const result = score(body)
          expect(result.total).toBe(
            result.factors.reduce((sum, f) => sum + f.points, 0),
          )
          expect(result.total).toBeGreaterThanOrEqual(0)
          expect(result.total).toBeLessThanOrEqual(100)
          await request(scorer).post('/score').send(body).expect(200, result)
        }
  await request(scorer).post('/score').send({ policy: 'unknown' }).expect(400)
  await request(scorer)
    .post('/score')
    .send({
      policy: 'Balanced',
      exposure: 'Public',
      sensitivity: 'Payment',
      unmanaged: true,
      org: 0,
    })
    .expect(400)
})
it('matches filtered aggregates against the underlying relations', async () => {
  const query = {
    sensitivity: 'Payment',
    provider: 'Azure',
    owner: 'Data Platform',
    exposure: 'Public',
    q: 'INVOICES',
  }
  const expected = db
    .prepare(
      "SELECT count(*) total FROM assets JOIN exposures ON asset=id WHERE org=0 AND owner=0 AND sensitivity='Payment' AND provider='Azure' AND exposure='Public' AND name LIKE '%invoices%'",
    )
    .get() as { total: number }
  expect(expected.total).toBeGreaterThan(0)
  await request(app)
    .get('/api/summary')
    .query(query)
    .expect(200, {
      ...expected,
      critical: expected.total,
      external: 0,
      publicCount: expected.total,
    })
  const { items } = (
    await request(app)
      .get('/api/assets')
      .query({ ...query, limit: 100 })
      .expect(200)
  ).body
  expect(items).toHaveLength(expected.total)
  for (const item of items)
    expect(item).toMatchObject({
      sensitivity: 'Payment',
      provider: 'Azure',
      owner: 'Data Platform',
      exposure: 'Public',
      name: expect.stringContaining('invoices'),
    })
  await request(app)
    .get('/api/summary')
    .query({ q: "' OR 1=1 --" })
    .expect(200, { total: 0, critical: 0, external: 0, publicCount: 0 })
})
it.each(['asc', 'desc'])(
  'walks tied pages in stable %s order',
  async (sort) => {
    const query = {
      sort,
      provider: 'GCP',
      sensitivity: 'Personal',
      exposure: 'External',
      limit: 37,
      policy: 'Access first',
    }
    const ids: string[] = []
    let cursor: string | undefined
    do {
      const response = await request(app)
        .get('/api/assets')
        .query({ ...query, cursor })
        .expect(200)
      ids.push(...response.body.items.map((a: Asset) => a.id))
      cursor = response.body.next
      if (cursor)
        await request(app)
          .get('/api/assets')
          .query({ ...query, cursor, policy: 'Balanced' })
          .expect(400)
    } while (cursor)
    expect(ids.length).toBeGreaterThan(37)
    expect(new Set(ids).size).toBe(ids.length)
    const rows = db
      .prepare(
        `SELECT id FROM assets JOIN exposures ON id=asset WHERE org=0 AND provider='GCP' AND sensitivity='Personal' AND exposure='External' ORDER BY access ${sort},id ${sort}`,
      )
      .pluck()
      .all()
    expect(ids).toEqual(rows)
  },
)
it.each([
  'limit=101',
  'limit=0',
  'limit=1.2',
  'sort=evil',
  'policy=bad',
  'provider=bad',
  'owner=bad',
  'exposure=bad',
  'sensitivity=bad',
  'cursor=oops',
  'org=1',
  'q=' + 'x'.repeat(81),
])('rejects %s', async (query) => {
  await request(app)
    .get('/api/assets?' + query)
    .expect(400)
})
it('isolates sessions and validates scoped detail and preview results against each rank', async () => {
  const agent = request.agent(app)
  await agent.get('/api/session').expect(200)
  await agent.post('/api/session').send({ org: 2 }).expect(400)
  await agent.post('/api/session').send({ org: 1 }).expect(200)
  await agent.get('/api/assets/0-00001').expect(404)
  await agent.get('/api/assets/0-00001/preview').expect(404)
  await agent.get('/api/assets').set('X-Organization', '0').expect(409)
  await request(app).get('/api/assets/1-00001').expect(404)
  for (const policy of policies) {
    const item = (await agent.get('/api/assets').query({ policy }).expect(200))
      .body.items[0]
    expect(item.id).toMatch(/^1-/)
    const path = '/api/assets/' + item.id
    const detail = (await agent.get(path).query({ policy }).expect(200)).body
    expect(detail.asset).toEqual(item)
    expect(detail.score.total).toBe(policy === 'Balanced' ? 95 : 100)
    await agent
      .get(path + '/preview')
      .query({ policy })
      .expect(200, detail.score)
  }
})
it('keeps lists readable when scoring fails and reports measured diagnostics', async () => {
  const offline = createApi(db, 'http://127.0.0.1:1')
  await request(offline).get('/api/assets').expect(200)
  await request(offline).get('/api/assets/0-00001').expect(503)
  const data = (await request(offline).get('/api/diagnostics').expect(200)).body
  expect(data).toMatchObject({
    requests: 2,
    errors: 1,
    scorer: false,
    benchmark: { samples: 7, indexed: { count: 50 }, scan: { count: 50 } },
  })
  expect(data.averageMs).toBeGreaterThan(0)
  expect(data.benchmark.indexed.plan.join()).toContain('by_balanced')
  expect(data.benchmark.scan.plan.join()).toContain('SCAN')
  expect(
    (await request(offline).get('/api/diagnostics')).body.benchmark,
  ).toEqual(data.benchmark)
})
it('matches stored scores to the domain formula across every seeded input', () => {
  const rows = db
    .prepare(
      'SELECT DISTINCT sensitivity, exposure, unmanaged, balanced, access FROM assets JOIN exposures ON id=asset',
    )
    .all() as (Asset & { balanced: number; access: number })[]
  expect(rows).toHaveLength(24)
  for (const row of rows) {
    for (const policy of policies) {
      const result = score({
        ...row,
        unmanaged: Boolean(row.unmanaged),
        policy,
      })
      expect(result.total).toBe(
        policy === 'Balanced' ? row.balanced : row.access,
      )
    }
  }
})
it('rejects a malformed successful scorer response', async () => {
  scorer.post('/broken/score', (_, res) => res.json({ total: 80, factors: [] }))
  const broken = createApi(db, origin + '/broken')
  await request(broken).get('/api/assets/0-00001').expect(503)
})
