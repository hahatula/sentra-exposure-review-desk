import { z } from 'zod'
export const organizations = ['Northstar Labs', 'Cobalt Systems'] as const
export const options = {
  sensitivity: ['Payment', 'Credentials', 'Personal', 'Internal'],
  provider: ['AWS', 'Azure', 'GCP'],
  exposure: ['Public', 'External', 'Internal'],
  owner: [
    'Data Platform',
    'Finance',
    'Infrastructure',
    'Security',
    'Product',
    'Analytics',
  ],
} as const
export const policies = ['Balanced', 'Access first'] as const
export const input = z.strictObject({
  policy: z.enum(policies),
  sensitivity: z.enum(options.sensitivity),
  exposure: z.enum(options.exposure),
  unmanaged: z.boolean(),
})
export type Input = z.infer<typeof input>
export function score(data: Input) {
  const balanced = data.policy === 'Balanced'
  const weights = balanced ? [50, 45, 35, 10] : [30, 28, 20, 5]
  const factors = [
    {
      label: data.sensitivity + ' data',
      points: weights[options.sensitivity.indexOf(data.sensitivity)],
    },
    {
      label: 'Public access',
      points: data.exposure === 'Public' ? (balanced ? 35 : 60) : 0,
    },
    {
      label: 'External sharing',
      points: data.exposure === 'External' ? (balanced ? 20 : 35) : 0,
    },
    { label: 'Unmanaged access', points: data.unmanaged ? 10 : 0 },
  ]
  return {
    policy: data.policy,
    factors,
    total: factors.reduce((sum, f) => sum + f.points, 0),
  }
}
export type Asset = Omit<Input, 'policy'> & {
  id: string
  name: string
  provider: string
  owner: string
  kind: string
  risk: number
}
export const filters = z.strictObject({
  q: z.string().trim().max(80).optional(),
  sensitivity: z.enum(options.sensitivity).optional(),
  provider: z.enum(options.provider).optional(),
  exposure: z.enum(options.exposure).optional(),
  owner: z.enum(options.owner).optional(),
  policy: z.enum(policies).default('Balanced'),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(200).optional(),
  sort: z.enum(['desc', 'asc']).default('desc'),
})
export type Summary = {
  total: number
  critical: number
  publicCount: number
  external: number
}
export type Page = { items: Asset[]; next: string | null }
export type Measurement = { ms: number; count: number; plan: string[] }
export type Diagnostics = {
  requests: number
  errors: number
  averageMs: number
  scorer: boolean
  benchmark: {
    indexed: Measurement
    scan: Measurement
    samples: number
    at: string
  }
}
