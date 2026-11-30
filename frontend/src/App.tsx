import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CalculationResult, Entity, InputSpec, Observation, Rate, Series } from './api'
import { api } from './api'
import ResultCard from './components/ResultCard'
import SeriesChart from './components/SeriesChart'
import PillNav from './components/PillNav'
import SideNav, { type SideKey } from './components/SideNav'
import BentoGrid from './components/BentoGrid'
import InfoSection from './components/InfoSection'
import { KNOWLEDGE_TOPICS } from './content/knowledge'

type InputMode = 'inegi' | 'counts' | 'value'

const number = (raw: string) => (raw.trim() === '' ? null : Number(raw))

function format(value: number) {
  return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(value)
}

const CALCULATOR_RATE_IDS = [
  'mortalidad_materna',
  'mortalidad_neonatal',
  'mortalidad_infantil',
  'mortalidad_niñez',
  'fecundidad_global',
  'natalidad',
]

type SectionId = 'inicio' | 'calculadora' | 'conocimiento'

const SECTION_ITEMS = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'calculadora', label: 'Calculadora' },
  { id: 'conocimiento', label: 'Base de Conocimiento' },
]

export default function App() {
  const [rates, setRates] = useState<Rate[]>([])
  const [entities, setEntities] = useState<Entity[]>([])
  const [rateId, setRateId] = useState('mortalidad_materna')
  const [entity, setEntity] = useState('00')
  const [year, setYear] = useState('')
  const [mode, setMode] = useState<InputMode>('inegi')
  const [numerator, setNumerator] = useState('')
  const [denominator, setDenominator] = useState('')
  const [value, setValue] = useState('')
  const [series, setSeries] = useState<Series | null>(null)
  const [preview, setPreview] = useState<Record<string, { value: number; year: string }>>({})
  const [result, setResult] = useState<CalculationResult | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [view, setView] = useState<SectionId>('inicio')
  const [sideKey, setSideKey] = useState<SideKey>('inicio')
  const [knowledgeTopic, setKnowledgeTopic] = useState(KNOWLEDGE_TOPICS[0]?.id ?? '')

  useEffect(() => {
    const initial = window.location.hash.replace('#', '')
    if (initial === 'inicio' || initial === 'calculadora' || initial === 'conocimiento') {
      setView(initial)
    }
  }, [])

  const rate = useMemo(
    () => rates.find((item) => item.id === rateId) ?? null,
    [rates, rateId],
  )
  const entityName = entities.find((item) => item.code === entity)?.name ?? ''
  const calculatorRates = useMemo(
    () => rates.filter((item) => CALCULATOR_RATE_IDS.includes(item.id)),
    [rates],
  )
  const chartKey = rate?.reference_key ?? rate?.inputs[0]?.indicator_key ?? null

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const responses = await Promise.all([api.health(), api.entities(), api.rates()])
        const entityData = responses[1]
        const rateData = responses[2]
        if (cancelled) return
        setEntities(entityData)
        setRates(rateData)
        const available = rateData.filter((item) => CALCULATOR_RATE_IDS.includes(item.id))
        if (available.length > 0 && !CALCULATOR_RATE_IDS.includes(rateId)) {
          setRateId(available[0].id)
        }
      } catch (reason) {
        if (!cancelled) setError(String(reason))
      }
    }
    void load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    setResult(null)
    setYear('')
    setNumerator('')
    setDenominator('')
    setValue('')
    setPreview({})
    setMode(rate && rate.inputs.length > 0 ? 'inegi' : 'value')
  }, [rateId, rate])

  const loadSeries = useCallback(
    async (refresh = false) => {
      if (!chartKey) {
        setSeries(null)
        return
      }
      try {
        setSeries(await api.series(chartKey, entity, refresh))
      } catch (reason) {
        setError(String(reason))
      }
    },
    [chartKey, entity],
  )

  useEffect(() => {
    void loadSeries()
  }, [loadSeries])

  useEffect(() => {
    setYear('')
  }, [entity])

  useEffect(() => {
    if (mode !== 'inegi' || !rate) {
      setPreview({})
      return
    }
    const inegiInputs = rate.inputs.filter(
      (item): item is InputSpec & { indicator_key: string } => Boolean(item.indicator_key),
    )
    if (inegiInputs.length === 0) {
      setPreview({})
      return
    }
    void Promise.all(
      inegiInputs.map((input) =>
        api.series(input.indicator_key, entity).then((item) => ({ key: input.key, item })),
      ),
    )
      .then((results) => {
        const updates: Record<string, { value: number; year: string }> = {}
        for (const { key, item } of results) {
          const observation = findObservation(item.observations, year)
          if (observation) updates[key] = { value: observation.value, year: observation.year }
        }
        setPreview(updates)
      })
      .catch(() => setPreview({}))
  }, [rate, mode, entity, year])

  async function calculate() {
    if (!rate) return
    setBusy(true)
    setError('')
    try {
      const useInegi = mode === 'inegi'
      setResult(
        await api.calculate({
          rate_id: rate.id,
          entity,
          year: year || null,
          use_inegi_inputs: useInegi,
          numerator: number(numerator),
          denominator: number(denominator),
          value: mode === 'value' ? number(value) : null,
        }),
      )
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  async function refreshFromInegi() {
    setBusy(true)
    setError('')
    try {
      await Promise.all([loadSeries(true), refreshPreview()])
    } catch (reason) {
      setError(String(reason))
    } finally {
      setBusy(false)
    }
  }

  async function refreshPreview() {
    if (!rate || mode !== 'inegi') return
    const inegiInputs = rate.inputs.filter(
      (item): item is InputSpec & { indicator_key: string } => Boolean(item.indicator_key),
    )
    const results = await Promise.all(
      inegiInputs.map((input) => api.series(input.indicator_key, entity, true)),
    )
    const updates: Record<string, { value: number; year: string }> = {}
    for (const input of inegiInputs) {
      const item = results.find((entry) => entry.key === input.key)
      if (!item) continue
      const observation = findObservation(item.observations, year)
      if (observation) updates[input.key] = { value: observation.value, year: observation.year }
    }
    setPreview(updates)
  }

  const years = series?.observations.map((item) => item.year) ?? []
  const recent = series?.observations.slice(0, 6) ?? []

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const goToPill = useCallback(
    (id: string) => {
      const next: SectionId = id === 'calculadora' ? 'calculadora' : id === 'conocimiento' ? 'conocimiento' : 'inicio'
      setView(next)
      if (next === 'inicio') setSideKey('inicio')
      else if (next === 'calculadora') setSideKey('calculadora')
      else {
        setSideKey('causas')
        setKnowledgeTopic('causas-mortalidad-materna')
      }
      window.history.replaceState(null, '', `#${next}`)
      scrollToTop()
    },
    [scrollToTop],
  )

  const goToSide = useCallback(
    (key: SideKey) => {
      setSideKey(key)
      if (key === 'inicio') {
        setView('inicio')
        window.history.replaceState(null, '', '#inicio')
        scrollToTop()
      } else if (key === 'calculadora') {
        setView('calculadora')
        window.history.replaceState(null, '', '#calculadora')
        scrollToTop()
      } else {
        setView('conocimiento')
        setKnowledgeTopic(key === 'causas' ? 'causas-mortalidad-materna' : 'nom-007')
        window.history.replaceState(null, '', '#conocimiento')
        scrollToTop()
      }
    },
    [scrollToTop],
  )

  const pillActive = view

  return (
    <>
      <PillNav items={SECTION_ITEMS} active={pillActive} onNavigate={goToPill} />
      <div className="app-shell">
        <SideNav active={sideKey} onNavigate={goToSide} />

        <div className="content">
          {view === 'inicio' && (
            <>
          <section className="hero card" id="inicio" aria-labelledby="hero-title">
            <div className="hero-copy">
              <p className="eyebrow">Panel de indicadores · INEGI</p>
              <h1 id="hero-title">Salud materno e infantil en México</h1>
              <p className="subtitle">
                Calcula tasas epidemiológicas con los datos reales del INEGI y explora la base de
                conocimiento sobre salud materna e infantil.
              </p>
              <div className="hero-actions">
                <button type="button" className="primary" onClick={() => goToSide('calculadora')}>
                  Ir a la Calculadora
                </button>
                <button type="button" className="ghost" onClick={() => goToSide('causas')}>
                  Explorar el Conocimiento
                </button>
              </div>
            </div>
          </section>

          <BentoGrid onCalculate={() => goToSide('calculadora')} />
            </>
          )}

          {view === 'calculadora' && (
          <main className="layout" id="calculadora">
            <section className="card controls" aria-labelledby="calculadora-title">
              <div className="calc-head">
                <div>
                  <p className="eyebrow">Sección 01 · Calculadora epidemiológica</p>
                  <h2 id="calculadora-title">Calculadora de Tasas</h2>
                </div>
              </div>

              <label>
                <span className="label">Tasa epidemiológica</span>
                <select value={rateId} onChange={(event) => setRateId(event.target.value)}>
                  {calculatorRates.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="row">
                <label>
                  <span className="label">Entidad federativa</span>
                  <select value={entity} onChange={(event) => setEntity(event.target.value)}>
                    {entities.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="label">Año</span>
                  <select value={year} onChange={(event) => setYear(event.target.value)}>
                    <option value="">Más reciente</option>
                    {years.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {rate && <p className="description">{rate.description}</p>}

              {rate && rate.formula && (
                <p className="formula-line">
                  <span className="label">Fórmula</span>
                  {rate.formula}
                </p>
              )}

              {rate && rate.inputs.length > 0 && (
                <div className="mode-switch" role="group" aria-label="Modo de entrada">
                  {rate.inputs.some((item) => item.indicator_key) && (
                    <button
                      className={mode === 'inegi' ? 'active' : ''}
                      onClick={() => setMode('inegi')}
                    >
                      Datos INEGI
                    </button>
                  )}
                  <button
                    className={mode === 'counts' ? 'active' : ''}
                    onClick={() => setMode('counts')}
                  >
                    Mis conteos
                  </button>
                  {rate.inputs.length === 0 && (
                    <button className={mode === 'value' ? 'active' : ''} onClick={() => setMode('value')}>
                      Mi valor
                    </button>
                  )}
                </div>
              )}

              {rate && mode === 'inegi' && rate.inputs.length > 0 && (
                <div className="preview">
                  <p className="muted small">
                    Se usarán las cifras registradas por el INEGI para {entityName || 'la entidad'}.
                  </p>
                  {rate.inputs.map((input) =>
                    input.indicator_key ? (
                      <div className="preview-row" key={input.key}>
                        <span>{input.label}</span>
                        <strong>
                          {preview[input.key] ? format(preview[input.key].value) : '—'}
                        </strong>
                        {preview[input.key] ? <span className="muted small">Año: {preview[input.key].year}</span> : null}
                      </div>
                    ) : (
                      <label key={input.key}>
                        <span className="label">{input.label}</span>
                        <input
                          type="number"
                          min="0"
                          value={input.key === rate.inputs[0].key ? numerator : denominator}
                          onChange={(event) =>
                            input.key === rate.inputs[0].key
                              ? setNumerator(event.target.value)
                              : setDenominator(event.target.value)
                          }
                          placeholder="0"
                        />
                        <span className="help">{input.help}</span>
                      </label>
                    ),
                  )}
                </div>
              )}

              {rate && mode === 'counts' && rate.inputs.length > 0 && (
                <div className="row">
                  {rate.inputs.map((input) => (
                    <label key={input.key}>
                      <span className="label">{input.label}</span>
                      <input
                        type="number"
                        min="0"
                        value={input.key === rate.inputs[0].key ? numerator : denominator}
                        onChange={(event) =>
                          input.key === rate.inputs[0].key
                            ? setNumerator(event.target.value)
                            : setDenominator(event.target.value)
                        }
                        placeholder="0"
                      />
                      <span className="help">{input.help}</span>
                    </label>
                  ))}
                </div>
              )}

              {rate && mode === 'value' && (
                <label>
                  <span className="label">Tu valor ({rate.unit})</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    placeholder="0"
                  />
                  <span className="help">Se comparará con el dato publicado por el INEGI.</span>
                </label>
              )}

              {error && <p className="error">{error}</p>}

              <div className="button-row">
                <button className="primary" onClick={() => void calculate()} disabled={busy || !rate}>
                  {busy ? 'Procesando…' : 'Calcular'}
                </button>
                <button className="secondary" onClick={() => void refreshFromInegi()} disabled={busy}>
                  Actualizar desde INEGI
                </button>
              </div>
            </section>

            <section className="results" aria-live="polite">
              {result && rate ? (
                <ResultCard result={result} rate={rate} />
              ) : (
                <section className="card empty">
                  <p className="eyebrow">Resultados</p>
                  <p>Elige una tasa y una entidad. Los datos se obtienen de servicios públicos del INEGI.</p>
                </section>
              )}

              <section className="card">
                <div className="chart-head">
                  <h2>Serie del INEGI</h2>
                  <span className={`source ${series?.source === 'inegi_api' ? 'live' : ''}`}>
                    {series?.source === 'inegi_api' ? 'Consulta en vivo' : 'Instantánea local'}
                  </span>
                </div>
                {series && (
                  <>
                    <SeriesChart observations={series.observations} label={entityName} />
                    <table className="observations">
                      <thead>
                        <tr>
                          <th>Año</th>
                          <th>Valor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recent.map((item: Observation) => (
                          <tr key={item.year}>
                            <td>{item.year}</td>
                            <td>{format(item.value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </section>
            </section>
          </main>
          )}

          {view === 'conocimiento' && <InfoSection activeTopic={knowledgeTopic} onTopicChange={setKnowledgeTopic} />}

          {view === 'conocimiento' && (
            <footer className="app-footer">
              <p>
                Fuentes: Banco de Indicadores y tabulados interactivos del INEGI. Las tasas calculadas con
                conteos registrados pueden diferir de los indicadores oficiales por metodología y ajustes
                de subregistro.
              </p>
            </footer>
          )}
        </div>
      </div>
    </>
  )
}

function findObservation(observations: Observation[], year: string): Observation | undefined {
  if (!year) return observations[0]
  return observations.find((item) => item.year === year) ?? observations[0]
}
