import { renameSync, rmSync } from 'node:fs'
import { seed } from '../apps/api/database'
const path = 'desk.sqlite.tmp'
rmSync(path, { force: true })
seed(path).close()
renameSync(path, 'desk.sqlite')
