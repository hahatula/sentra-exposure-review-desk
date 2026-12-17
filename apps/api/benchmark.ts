import type Database from 'better-sqlite3'
import type { Diagnostics } from '../../packages/contracts'
export function benchmark(
  db: Database.Database,
  org: number,
): Diagnostics['benchmark'] {
  const samples = 7
  function run(index: string) {
    const sql = `SELECT id,balanced FROM assets ${index} WHERE org=? ORDER BY balanced DESC,id DESC LIMIT 50`
    const query = db.prepare(sql)
    const plan = (
      db.prepare('EXPLAIN QUERY PLAN ' + sql).all(org) as { detail: string }[]
    ).map((row) => row.detail)
    const count = query.all(org).length
    const start = performance.now()
    for (let i = 0; i < samples; i++) query.all(org)
    return { plan, count, ms: (performance.now() - start) / samples }
  }
  return {
    samples,
    indexed: run('INDEXED BY by_balanced'),
    scan: run('NOT INDEXED'),
    at: new Date().toISOString(),
  }
}
