import express from 'express'
import { input, score } from '../../packages/contracts'
export function createScorer() {
  const app = express()
  app.use(express.json({ limit: '2kb' }))
  app.get('/health', (_, res) => res.json({ ok: true }))
  app.post('/score', (req, res) => {
    const parsed = input.safeParse(req.body)
    if (!parsed.success)
      return void res.status(400).json({ error: 'Invalid scoring input' })
    res.json(score(parsed.data))
  })
  app.use(((_err, _req, res, _next) =>
    res
      .status(400)
      .json({ error: 'Invalid JSON' })) as express.ErrorRequestHandler)
  return app
}
