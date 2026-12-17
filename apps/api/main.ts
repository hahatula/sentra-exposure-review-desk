import Database from 'better-sqlite3'
import { createApi } from './app'
const url = new URL(process.env.SCORING_URL || 'http://127.0.0.1:8101')
if (
  !['http:', 'https:'].includes(url.protocol) ||
  url.username ||
  url.password ||
  url.pathname !== '/' ||
  url.search ||
  url.hash ||
  (process.env.RENDER && url.protocol !== 'https:')
)
  throw Error('Provide a scoring service origin. Render requires public HTTPS.')
createApi(new Database('desk.sqlite', { readonly: true }), url.origin).listen(
  Number(process.env.PORT || 8100),
  '0.0.0.0',
)
