export interface Entity {
  code: string
  name: string
}

export interface InputSpec {
  key: string
  label: string
  indicator_key: string | null
  help: string
}

export interface Rate {
  id: string
  name: string
  description: string
  magnitude: number
  unit: string
  formula: string
  inputs: InputSpec[]
  numerator?: InputSpec | null
  denominator?: InputSpec | null
  reference_key: string | null
  chart_key: string | null
  notes: string
  sources: string[]
}

export interface Observation {
  year: string
  value: number
}

export interface Series {
  key: string
  entity: string
  observations: Observation[]
  source: 'inegi_api' | 'inegi_snapshot'
  retrieved_at: string
  notice: string | null
}

export interface Reference {
  available: boolean
  year: string | null
  value: number | null
  series: Observation[]
  source: string | null
}

export interface Comparison {
  available: boolean
  difference: number | null
  percent_difference: number | null
  relation: 'above' | 'below' | 'equal' | null
  reference_year: string | null
  source: string | null
}

export interface CalculationResult {
  rate_id: string
  entity: string
  year: string | null
  computed: number
  magnitude: number
  unit: string
  formula: string
  input_source: 'user' | 'inegi'
  inputs: Record<string, number>
  reference: Reference
  comparison: Comparison
  interpretation: string
}

export interface Health {
  status: string
  inegi_snapshot_generated_at: string | null
  inegi_token_configured: boolean
  indicators: number
  rates: number
}

const environment = import.meta as unknown as { env?: Record<string, string | undefined> }
const base = environment.env?.VITE_API_URL ?? ''

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!response.ok) {
    let detail = `Error ${response.status}`
    try {
      const body = (await response.json()) as { detail?: string }
      if (body.detail) detail = body.detail
    } catch {
      // Sin cuerpo JSON
    }
    throw new Error(detail)
  }
  return (await response.json()) as T
}

export const api = {
  health: () => request<Health>('/api/health'),
  entities: () => request<Entity[]>('/api/entities'),
  rates: () => request<Rate[]>('/api/rates'),
  series: (key: string, entity: string, refresh = false) =>
    request<Series>(`/api/data/${key}?entity=${entity}&refresh=${refresh}`),
  calculate: (body: {
    rate_id: string
    entity: string
    year?: string | null
    numerator?: number | null
    denominator?: number | null
    value?: number | null
    use_inegi_inputs?: boolean
    refresh?: boolean
  }) => request<CalculationResult>('/api/calculate', { method: 'POST', body: JSON.stringify(body) }),
}
