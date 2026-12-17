import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useMutation,
} from '@tanstack/react-query'
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Building2,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Database,
  Globe2,
  Layers,
  LayoutGrid,
  Link2,
  Search,
  ShieldAlert,
  Share2,
  SlidersHorizontal,
  X,
  KeyRound,
  CreditCard,
  UserRound,
  FileText,
} from 'lucide-react'
import {
  options,
  organizations,
  policies,
  type Asset,
  type Page,
  type Summary,
} from '../../packages/contracts'
import {
  api,
  Details,
  DiagnosticsView,
  Exposure,
  Failure,
  Guide,
  Modal,
  Provider,
  Risk,
  Select,
  github,
} from './ui'
import '@fontsource-variable/inter/index.css'
import './style.css'
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
})
const format = (n: number) => n.toLocaleString('en-US')
const initial = () => new URLSearchParams(location.search)
const labels = {
  sensitivity: 'Sensitivity',
  provider: 'Provider',
  exposure: 'Exposure',
  owner: 'Owner',
}
function ShareLink() {
  const [status, setStatus] = useState('Copy link')
  useEffect(() => {
    if (status === 'Copy link') return
    const timer = setTimeout(() => setStatus('Copy link'), 3000)
    return () => clearTimeout(timer)
  }, [status])
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href)
      setStatus('Copied')
    } catch {
      setStatus('Copy the URL')
    }
  }
  return (
    <button onClick={copyLink} aria-live="polite">
      <Link2 />
      {status}
    </button>
  )
}
function App() {
  const session = useQuery({
    queryKey: ['session'],
    queryFn: () => api<{ org: number }>('session'),
    staleTime: Infinity,
  })
  if (session.error)
    return <Failure error={session.error} retry={session.refetch} />
  return session.data ? <Desk org={session.data.org} /> : <p>Opening desk…</p>
}
function Desk({ org }: { org: number }) {
  const [params, setParams] = useState(initial)
  const [draft, setDraft] = useState(params.get('q') || '')
  const [asset, setAsset] = useState<Asset>()
  const [guide, setGuide] = useState(false)
  const [savedScroll, setSavedScroll] = useState(0)
  function openAsset(item: Asset) {
    setSavedScroll(window.scrollY)
    setAsset(item)
  }
  function closePanel() {
    if (asset) requestAnimationFrame(() => window.scrollTo(0, savedScroll))
    setAsset(undefined)
    setGuide(false)
  }
  const [stack, setStack] = useState<string[]>([])
  const diagnostics = params.get('view') === 'diagnostics'
  const policy = params.get('policy') || policies[0]
  const ascending = params.get('sort') === 'asc'
  const active =
    Object.keys(labels).some((key) => params.has(key)) || params.has('q')
  function commit(next: URLSearchParams, replace = false) {
    history[replace ? 'replaceState' : 'pushState'](
      {},
      '',
      next.size ? '?' + next : location.pathname,
    )
    setParams(next)
  }
  function change(key: string, value: string, replace = false) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setStack([])
    commit(next, replace)
  }
  function clear() {
    setDraft('')
    setStack([])
    const next = new URLSearchParams()
    if (policies.some((p) => p === policy) && policy !== policies[0])
      next.set('policy', policy)
    if (ascending) next.set('sort', 'asc')
    commit(next)
  }
  useEffect(() => {
    function restore() {
      setParams(initial())
      setDraft(initial().get('q') || '')
      setStack([])
      setAsset(undefined)
      setGuide(false)
    }
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])
  useEffect(() => {
    if (draft === (params.get('q') || '')) return
    const timer = setTimeout(() => change('q', draft, true), 250)
    return () => clearTimeout(timer)
  }, [draft, params])
  const switchOrg = useMutation({
    mutationFn: (index: number) => api('session', org, { org: index }),
    onSuccess: (_, index) => {
      setStack([])
      client.setQueryData(['session'], { org: index })
      client.removeQueries({ type: 'inactive' })
    },
  })
  const query = new URLSearchParams(params)
  query.delete('cursor')
  query.delete('limit')
  query.delete('view')
  const base = query.toString()
  if (stack.length) query.set('cursor', stack.at(-1)!)
  const list = useQuery({
    queryKey: ['list', org, query.toString()],
    queryFn: () => api<Page>('assets?' + query, org),
    enabled: !diagnostics,
  })
  const counts = useQuery({
    queryKey: ['counts', org, base],
    queryFn: () => api<Summary>('summary?' + base, org),
    enabled: !diagnostics,
  })
  const totals = counts.data
  const failed = list.error || counts.error
  function page(next?: string) {
    setStack(next ? [...stack, next] : stack.slice(0, -1))
    window.scrollTo(0, 0)
  }
  return (
    <>
      <header>
        <div className="wrap top">
          <div className="brand">
            <Layers size={29} strokeWidth={2.4} />
            Exposure Review Desk
          </div>
          <nav>
            {['Inventory', 'Diagnostics'].map((label, i) => (
              <button
                key={label}
                aria-current={diagnostics === !!i ? 'page' : undefined}
                onClick={() => change('view', i ? 'diagnostics' : '')}
              >
                {i ? <Activity /> : <LayoutGrid />}
                {label}
              </button>
            ))}
          </nav>
          <div className="org">
            <Select
              label="Organization"
              values={organizations}
              value={organizations[org]}
              change={(v) =>
                switchOrg.mutate(
                  organizations.indexOf(v as (typeof organizations)[number]),
                )
              }
            >
              <Building2 />
            </Select>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="between utility">
          <span className="demo">
            <i />
            Synthetic demo data
          </span>
          <div className="actions">
            <ShareLink key={params.toString()} />
            <button onClick={() => setGuide(true)}>
              <CircleHelp />
              Demo guide
            </button>
          </div>
        </div>
        {switchOrg.error && (
          <Failure error={switchOrg.error} retry={() => location.reload()} />
        )}
        {diagnostics ? (
          <DiagnosticsView org={org} />
        ) : (
          <>
            <div className="between heading">
              <h1>Asset inventory</h1>
              <div className="policy">
                Scoring policy
                <Select
                  label="Scoring policy"
                  values={policies}
                  value={policy}
                  change={(v) => change('policy', v)}
                >
                  <SlidersHorizontal />
                </Select>
              </div>
            </div>
            <div className="stats">
              {(
                [
                  ['Total assets', totals?.total, Database],
                  ['Critical risk', totals?.critical, ShieldAlert],
                  ['Public access', totals?.publicCount, Globe2],
                  ['External sharing', totals?.external, Share2],
                ] as const
              ).map(([title, value, Icon]) => (
                <section key={title}>
                  <div>
                    <span>{title}</span>
                    <strong>{value === undefined ? '—' : format(value)}</strong>
                  </div>
                  <div className="icon">
                    <Icon />
                  </div>
                </section>
              ))}
            </div>
            <div className="panel">
              <div className="filters">
                <label className="search">
                  <Search />
                  <input
                    type="search"
                    aria-label="Search assets"
                    placeholder="Search assets by name…"
                    maxLength={80}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                </label>
                {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
                  <Select
                    key={key}
                    label={labels[key]}
                    values={options[key]}
                    value={params.get(key) || ''}
                    empty={labels[key]}
                    change={(v) => change(key, v)}
                  />
                ))}
                {(active || failed) && (
                  <button
                    className="clear"
                    aria-label="Clear filters"
                    onClick={clear}
                  >
                    <X />
                    Clear
                  </button>
                )}
              </div>
              {failed ? (
                <Failure
                  error={failed}
                  retry={() => {
                    list.refetch()
                    counts.refetch()
                  }}
                />
              ) : !list.data ? (
                <div className="empty" role="status">
                  Loading assets…
                </div>
              ) : !list.data.items.length ? (
                <div className="empty">
                  <h3>No matching assets</h3>
                  <button onClick={clear}>Reset filters</button>
                </div>
              ) : (
                <>
                  <table>
                    <thead>
                      <tr>
                        <th>Asset</th>
                        <th>Sensitivity</th>
                        <th>Exposure</th>
                        <th>Owner</th>
                        <th aria-sort={ascending ? 'ascending' : 'descending'}>
                          <button
                            onClick={() =>
                              change('sort', ascending ? 'desc' : 'asc')
                            }
                          >
                            Risk score {ascending ? <ArrowUp /> : <ArrowDown />}
                          </button>
                        </th>
                        <th aria-label="Open" />
                      </tr>
                    </thead>
                    <tbody>
                      {list.data.items.map((item) => {
                        const Icon = {
                          Payment: CreditCard,
                          Credentials: KeyRound,
                          Personal: UserRound,
                          Internal: FileText,
                        }[item.sensitivity]
                        return (
                          <tr key={item.id} onClick={() => openAsset(item)}>
                            <td>
                              <button className="identity">
                                <Provider name={item.provider} />
                                <span>
                                  {item.name}
                                  <small>
                                    {item.provider} · {item.kind}
                                  </small>
                                </span>
                              </button>
                            </td>
                            <td>
                              <span className="sensitive">
                                <Icon />
                                {item.sensitivity}
                              </span>
                            </td>
                            <td>
                              <Exposure value={item.exposure} />
                            </td>
                            <td>{item.owner}</td>
                            <td>
                              <Risk value={item.risk} />
                            </td>
                            <td>
                              <ChevronRight />
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  <div className="between pagination">
                    {format(stack.length * 20 + 1)}–
                    {format(stack.length * 20 + list.data.items.length)} of{' '}
                    {totals ? format(totals.total) : '…'} assets
                    <div>
                      <button disabled={!stack.length} onClick={() => page()}>
                        <ChevronLeft />
                        Previous
                      </button>
                      <button
                        disabled={!list.data.next}
                        onClick={() => page(list.data.next!)}
                      >
                        Next
                        <ChevronRight />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </>
        )}
        <footer className="between">
          Exposure Review Desk
          <a href={github}>
            GitHub {import.meta.env.VITE_GITHUB_URL ? '' : 'search'} ↗
          </a>
        </footer>
      </main>
      {(guide || asset) && (
        <Modal
          close={closePanel}
          title={guide ? 'Demo guide' : 'Asset details'}
        >
          {guide ? (
            <Guide />
          ) : (
            asset && (
              <Details
                org={org}
                asset={asset}
                policy={policy}
                change={(v) => change('policy', v)}
              />
            )
          )}
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <App />
  </QueryClientProvider>,
)
