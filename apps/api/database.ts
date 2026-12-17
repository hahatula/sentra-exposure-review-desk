import Database from 'better-sqlite3'
import {
  options,
  organizations,
  score,
  policies,
} from '../../packages/contracts'
export function seed(path = ':memory:') {
  const db = new Database(path)
  db.pragma('foreign_keys=ON')
  db.transaction(() => {
    db.exec(`
CREATE TABLE organizations(id INTEGER PRIMARY KEY,name TEXT UNIQUE NOT NULL);
CREATE TABLE owners(org INTEGER REFERENCES organizations,id INTEGER,name TEXT NOT NULL,PRIMARY KEY(org,id));
CREATE TABLE assets(id TEXT PRIMARY KEY,org INTEGER NOT NULL,owner INTEGER NOT NULL,name TEXT NOT NULL,kind TEXT NOT NULL,provider TEXT NOT NULL,sensitivity TEXT NOT NULL,balanced INTEGER NOT NULL,access INTEGER NOT NULL,FOREIGN KEY(org,owner) REFERENCES owners(org,id));
CREATE TABLE exposures(asset TEXT PRIMARY KEY REFERENCES assets,exposure TEXT NOT NULL,unmanaged INTEGER NOT NULL);`)
    const asset = db.prepare('INSERT INTO assets VALUES(?,?,?,?,?,?,?,?,?)')
    const exposure = db.prepare('INSERT INTO exposures VALUES(?,?,?)')
    let state = 19283
    function pick<T>(values: readonly T[]) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0
      return values[Math.floor((state / 4294967296) * values.length)]
    }
    organizations.forEach((name, org) => {
      db.prepare('INSERT INTO organizations VALUES(?,?)').run(org, name)
      options.owner.forEach((owner, id) =>
        db.prepare('INSERT INTO owners VALUES(?,?,?)').run(org, id, owner),
      )
      for (let i = 1; i <= 25000; i++) {
        const suffix = String(i).padStart(5, '0')
        const id = org + '-' + suffix
        const provider = pick(options.provider)
        const sensitivity = pick(options.sensitivity)
        const access = pick([
          ...options.exposure,
          'Internal',
          'Internal',
        ] as const)
        const unmanaged = pick([true, false, false])
        const kind = pick(
          {
            AWS: ['S3 bucket', 'RDS database', 'Redshift table'],
            Azure: ['Blob container', 'SQL database'],
            GCP: ['Cloud Storage', 'BigQuery table'],
          }[provider],
        )
        const topic = pick(
          {
            Payment: ['payments', 'billing', 'card-transactions', 'invoices'],
            Credentials: ['api-keys', 'service-tokens', 'secrets'],
            Personal: ['customer-profiles', 'contacts', 'accounts'],
            Internal: ['events', 'telemetry', 'reports'],
          }[sensitivity],
        )
        const label = [
          topic,
          pick(['archive', 'exports', 'snapshot', 'backup', 'ledger', 'raw']),
          pick(['prod', 'dev', 'staging']),
          suffix,
        ].join('-')
        asset.run(
          id,
          org,
          options.owner.indexOf(pick(options.owner)),
          label,
          kind,
          provider,
          sensitivity,
          ...policies.map(
            (policy) =>
              score({ policy, sensitivity, exposure: access, unmanaged }).total,
          ),
        )
        exposure.run(id, access, +unmanaged)
      }
    })
    db.exec(
      'CREATE INDEX by_balanced ON assets(org,balanced DESC,id DESC); CREATE INDEX by_access ON assets(org,access DESC,id DESC);',
    )
  })()
  return db
}
