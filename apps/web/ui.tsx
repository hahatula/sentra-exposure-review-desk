import { useEffect, useRef, type ReactNode } from 'react'
import {
  X,
  ChevronDown,
  Globe2,
  LockKeyhole,
  Share2,
  ArrowRight,
  ExternalLink,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import {
  policies,
  type Asset,
  type Diagnostics,
  type score,
} from '../../packages/contracts'
export async function api<T>(
  path: string,
  org?: number,
  body?: unknown,
): Promise<T> {
  const res = await fetch('/api/' + path, {
    headers: {
      ...(org === undefined ? {} : { 'X-Organization': String(org) }),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    method: body ? 'POST' : 'GET',
    body: JSON.stringify(body),
  })
  if (!res.ok) throw Error((await res.json()).error)
  return res.json()
}
export function Failure({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert">
      {error.message} <button onClick={retry}>Retry</button>
    </div>
  )
}
export function Select({
  label,
  value,
  values,
  change,
  children,
  empty,
}: {
  label: string
  value: string
  values: readonly string[]
  change: (value: string) => void
  children?: ReactNode
  empty?: string
}) {
  return (
    <label className={'select ' + (empty && value ? 'chosen' : '')}>
      {children}
      <span>{value || empty}</span>
      <ChevronDown size={15} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {empty && <option value="">{empty}</option>}
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  )
}
export function Provider({ name }: { name: string }) {
  return (
    <span className="provider" aria-hidden="true">
      {name === 'AWS' ? (
        <svg viewBox="0 0 36 32">
          <text
            x="2"
            y="18"
            fontSize="19"
            fontWeight="600"
            letterSpacing="-1"
            fill="#23364a"
          >
            aws
          </text>
          <path
            d="M2 21Q17 31 32 21M28 21l5-1-1 5"
            stroke="#ff9900"
            strokeWidth="2"
            fill="none"
          />
        </svg>
      ) : name === 'Azure' ? (
        <svg viewBox="0 0 32 32">
          <path fill="#0875bc" d="M10 3h9L10 29H1z" />
          <path fill="#005695" d="M9 19h16l5 10H21z" />
          <path fill="#24adf0" d="M13 3h9l9 26H21z" />
        </svg>
      ) : (
        <svg viewBox="0 0 36 32" fill="none" strokeWidth="5.8">
          <path d="M9 15A10 10 0 0 1 26 9" stroke="#ea4335" />
          <path d="M24 7Q28 10 28 14A6 6 0 0 1 26 26H17" stroke="#4285f4" />
          <path d="M18 26H10Q7 26 5 23" stroke="#34a853" />
          <path d="M6 24A6 6 0 1 1 16 18" stroke="#fbbc04" />
        </svg>
      )}
    </span>
  )
}
export function Exposure({ value }: { value: string }) {
  const Icon =
    value === 'Public' ? Globe2 : value === 'External' ? Share2 : LockKeyhole
  return (
    <span className={'pill ' + value}>
      <Icon size={14} />
      {value}
    </span>
  )
}
export function Risk({ value }: { value: number }) {
  const label =
    value >= 85
      ? 'Critical'
      : value >= 65
        ? 'High'
        : value >= 40
          ? 'Medium'
          : 'Low'
  return (
    <span className={'risk ' + label}>
      <b>{value}</b>
      <span className="meter">
        <i style={{ width: value + '%' }} />
      </span>
      {label}
    </span>
  )
}
export function Modal({
  close,
  title,
  children,
}: {
  close: () => void
  title: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <article>
        <div className="between">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </article>
    </dialog>
  )
}
export function Details({
  asset,
  policy,
  org,
  change,
}: {
  asset: Asset
  policy: string
  org: number
  change: (value: string) => void
}) {
  const result = useQuery({
    queryKey: ['live', org, asset.id, policy],
    queryFn: () =>
      api<{ score: ReturnType<typeof score> }>(
        'assets/' + asset.id + '?policy=' + encodeURIComponent(policy),
        org,
      ),
    gcTime: 0,
  })
  return (
    <>
      <div className="identity">
        <Provider name={asset.provider} />
        <div>
          <strong>{asset.name}</strong>
          <small>
            {asset.provider} · {asset.kind} · {asset.id}
          </small>
        </div>
      </div>
      <dl>
        {Object.entries({
          Sensitivity: asset.sensitivity,
          Owner: asset.owner,
          Exposure: <Exposure value={asset.exposure} />,
          'Access management': asset.unmanaged ? 'Unmanaged' : 'Managed',
        }).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <h3>Scoring policy</h3>
      <div className="switch">
        {policies.map((p) => (
          <button key={p} aria-pressed={p === policy} onClick={() => change(p)}>
            {p}
          </button>
        ))}
      </div>
      <p>
        {policy === 'Balanced'
          ? 'Gives more weight to sensitive data.'
          : 'Gives more weight to public and external access.'}
      </p>
      {result.isFetching ? (
        <p role="status">Contacting scoring service…</p>
      ) : result.error ? (
        <Failure error={result.error} retry={result.refetch} />
      ) : (
        result.data && (
          <div className="box">
            <div className="between">
              <h3>Live risk score</h3>
              <Risk value={result.data.score.total} />
            </div>
            <dl>
              {result.data.score.factors.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>+{f.points}</dd>
                </div>
              ))}
            </dl>
          </div>
        )
      )}
      <p>
        Illustrative scoring on synthetic data. Changing policy also updates
        inventory ranking.
      </p>
    </>
  )
}
export function DiagnosticsView({ org }: { org: number }) {
  const query = useQuery({
    queryKey: ['diagnostics', org],
    queryFn: () => api<Diagnostics>('diagnostics', org),
  })
  const data = query.data
  if (query.error) return <Failure error={query.error} retry={query.refetch} />
  if (!data) return <p>Checking services…</p>
  const b = data.benchmark
  return (
    <>
      <div className="between heading">
        <h1>Diagnostics</h1>
        <button disabled={query.isFetching} onClick={() => query.refetch()}>
          {query.isFetching ? 'Checking…' : 'Refresh'}
        </button>
      </div>
      <div className="box">
        <h2>Service health</h2>
        <p>
          API · Healthy　 /　 Scorer · {data.scorer ? 'Healthy' : 'Unavailable'}
        </p>
        <h3>
          {data.requests} completed API requests　 /　 {data.errors} errors　
          /　 {data.averageMs.toFixed(2)} ms mean latency
        </h3>
        <p>
          Process-wide counters reset on restart. Errors include HTTP 4xx and
          5xx.
        </p>
      </div>
      <div className="box">
        <h2>SQLite query comparison</h2>
        <p>
          Top 50 assets in this organization by Balanced score. Mean of{' '}
          {b.samples} timed runs after warm-up, cached for 60 seconds. Measured
          at {new Date(b.at).toLocaleTimeString()}.
        </p>
        <div className="plans">
          {[b.indexed, b.scan].map((item, i) => (
            <section key={i}>
              <h3>{i ? 'Without index' : 'With index'}</h3>
              <strong>
                {item.ms.toFixed(3)} ms · {item.count} rows
              </strong>
              {item.plan.map((line) => (
                <code key={line}>{line}</code>
              ))}
            </section>
          ))}
        </div>
        <p>
          This 50,000-row demonstration illustrates query design. Enterprise
          workloads and speedups cannot be inferred from these timings.
        </p>
      </div>
    </>
  )
}
export const github =
  import.meta.env.VITE_GITHUB_URL ||
  'https://github.com/search?q=sentra-exposure-review-desk&type=repositories'
export function Guide() {
  return (
    <>
      <p>
        Explore 50,000 synthetic cloud assets split evenly between two fictional
        organizations. This demo has no connection to cloud accounts.
      </p>
      <h3>Try an investigation</h3>
      <p>
        Choose Payment under Sensitivity and Public under Exposure. Open the
        first asset, compare policies, then copy the filtered URL. Links use the
        recipient’s current organization.
      </p>
      <h3>How scores work</h3>
      <p>
        Add one sensitivity weight, one exposure weight and 10 for unmanaged
        access. Values below show Balanced <ArrowRight size={13} /> Access
        first.
      </p>
      <dl>
        {Object.entries({
          Payment: '50 → 30',
          Credentials: '45 → 28',
          Personal: '35 → 20',
          Internal: '10 → 5',
          Public: '35 → 60',
          External: '20 → 35',
          'Internal access': '0 → 0',
        }).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p>Critical ≥ 85 · High ≥ 65 · Medium ≥ 40 · Low &lt; 40</p>
      <p>
        These formulas are illustrative and independent of Sentra’s model.
        Anonymous organization switching demonstrates tenant scoping without
        production authentication.
      </p>
      <a href={github}>
        GitHub{' '}
        {import.meta.env.VITE_GITHUB_URL ? 'repository' : 'repository search'}{' '}
        <ExternalLink size={14} />
      </a>
    </>
  )
}
