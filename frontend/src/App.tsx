import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CalculationResult, Entity, InputSpec, Observation, Rate, Series } from './api'
import { api } from './api'
import ResultCard from './components/ResultCard'
import SeriesChart from './components/SeriesChart'
import SideNav, { type SideKey } from './components/SideNav'
import BentoGrid from './components/BentoGrid'
import InfoSection from './components/InfoSection'
import IndicatorExplorer from './components/IndicatorExplorer'
import {
  INDICATOR_CONTENT,
  KNOWLEDGE_TOPICS,
  NORMATIVA_TOPIC_IDS,
  type KnowledgeTopic,
} from './content/knowledge'

type InputMode = 'inegi' | 'calculadora'
type SectionId = SideKey

const number = (raw: string) => (raw.trim() === '' ? null : Number(raw))

function format(value: number) {
  return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(value)
}

const CALCULATOR_RATE_IDS = [
  'mortalidad_infantil',
  'mortalidad_materna',
  'natalidad',
  'fecundidad_global',
  'mortalidad_neonatal',
  'mortalidad_niñez',
]

const VALID_SECTIONS: SectionId[] = ['inicio', 'calculadora', 'causas', 'normativa']

function sectionFromHash(hash: string): SectionId {
  const value = hash.replace('#', '')
  if (VALID_SECTIONS.includes(value as SectionId)) return value as SectionId
  if (value === 'conocimiento') return 'causas'
  return 'inicio'
}

function defaultModeFor(rate: Rate | null): InputMode {
  if (!rate) return 'inegi'
  const allInegi = rate.inputs.length > 0 && rate.inputs.every((item) => item.indicator_key)
  return rate.reference_key || allInegi ? 'inegi' : 'calculadora'
}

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
  const [tgfRates, setTgfRates] = useState<string[]>(Array(7).fill(''))
  const [series, setSeries] = useState<Series | null>(null)
  const [inputYears, setInputYears] = useState<Record<string, string[]>>({})
  const [result, setResult] = useState<CalculationResult | null>(null)
  const [error, setError] = useState('')
  const [seriesError, setSeriesError] = useState('')
  const [liveStatus, setLiveStatus] = useState<'checking' | 'live' | 'fallback'>('checking')
  const [busy, setBusy] = useState(false)

  // Único estado de navegación: solo se renderiza la sección activa.
  const [activeSection, setActiveSection] = useState<SectionId>(() => sectionFromHash(window.location.hash))
  const [knowledgeTopic, setKnowledgeTopic] = useState<string>(NORMATIVA_TOPIC_IDS[0])
  const [indicatorRateId, setIndicatorRateId] = useState<string>(CALCULATOR_RATE_IDS[0])
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches)

  useEffect(() => {
    const syncFromHash = () => {
      setActiveSection(sectionFromHash(window.location.hash))
    }
    window.addEventListener('popstate', syncFromHash)
    window.addEventListener('hashchange', syncFromHash)
    return () => {
      window.removeEventListener('popstate', syncFromHash)
      window.removeEventListener('hashchange', syncFromHash)
    }
  }, [])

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
        if (!cancelled) {
          console.error('No se pudo inicializar la aplicación', reason)
          setError(reason instanceof Error ? reason.message : String(reason))
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
  const isConsultable = (rate: Rate | null) =>
    Boolean(rate && (rate.reference_key || (rate.inputs.length > 0 && rate.inputs.every((item) => item.indicator_key))))
  const consultaRates = calculatorRates.filter((item) => isConsultable(item))
  const chartKey =
    rate?.chart_key ??
    rate?.reference_key ??
    rate?.inputs.find((item) => item.indicator_key)?.indicator_key ??
    null
  const chartLabel = useMemo(() => {
    if (!rate) return 'Serie del INEGI'
    if (chartKey && chartKey === rate.reference_key) {
      return `Referencia INEGI · ${rate.name}`
    }
    const input = rate.inputs.find((item) => item.indicator_key === chartKey)
    return input?.label ?? 'Serie del INEGI'
  }, [rate, chartKey])
  const yearOptions = useMemo(() => {
    if (!rate) return []
    const keys = rate.inputs
      .map((item) => item.indicator_key)
      .filter((key): key is string => Boolean(key))
    const lists = keys
      .map((key) => inputYears[key])
      .filter((list): list is string[] => Boolean(list))
    if (lists.length === 0) {
      return [...new Set(series?.observations.map((item) => item.year) ?? [])].sort((a, b) =>
        b.localeCompare(a),
      )
    }
    let common = new Set(lists[0])
    for (const list of lists.slice(1)) {
      const next = new Set(list)
      common = new Set([...common].filter((year) => next.has(year)))
    }
    const values = common.size > 0 ? [...common] : lists[0]
    return [...new Set(values)].sort((a, b) => b.localeCompare(a))
  }, [rate, inputYears, series])
  const normativaTopics = useMemo<KnowledgeTopic[]>(() => {
    const topics = NORMATIVA_TOPIC_IDS.map(
      (id) => KNOWLEDGE_TOPICS.find((item) => item.id === id),
    ).filter((item): item is KnowledgeTopic => Boolean(item))
    return topics
  }, [])

  useEffect(() => {
    setResult(null)
    setError('')
    setYear('')
    setNumerator('')
    setDenominator('')
    setValue('')
    setInputYears({})
    setSeriesError('')
    setLiveStatus('checking')
    setMode(defaultModeFor(rate))
    setTgfRates(Array(7).fill(''))
  }, [rateId, rate])

  const loadSeries = useCallback(
    async (refresh = false) => {
      if (!chartKey) {
        setSeries(null)
        setSeriesError('Esta tasa no tiene una serie histórica asociada en el INEGI.')
        setLiveStatus('fallback')
        return
      }
      if (!refresh) setSeries(null)
      setSeriesError('')
      setLiveStatus('checking')
      try {
        const next = await api.series(chartKey, entity, refresh)
        setSeries(next)
        setLiveStatus(next.source === 'inegi_api' && !next.notice ? 'live' : 'fallback')
        if (next.observations.length === 0) {
          setSeriesError('El INEGI no devolvió observaciones para esta serie.')
        }
      } catch (reason) {
        const message = reason instanceof Error ? reason.message : String(reason)
        console.error('No se pudo cargar la serie del INEGI', { key: chartKey, entity, reason })
        setSeries(null)
        setSeriesError(message)
        setLiveStatus('fallback')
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
      setInputYears({})
      return
    }
    const inegiInputs = rate.inputs.filter(
      (item): item is InputSpec & { indicator_key: string } => Boolean(item.indicator_key),
    )
    if (inegiInputs.length === 0) {
      setInputYears({})
      return
    }
    void Promise.all(
      inegiInputs.map((input) =>
        api.series(input.indicator_key, entity).then((item) => ({ key: input.indicator_key, item })),
      ),
    )
      .then((results) => {
        const yearsByKey: Record<string, string[]> = {}
        for (const { key, item } of results) {
          yearsByKey[key] = item.observations.map((observation) => observation.year)
        }
        setInputYears(yearsByKey)
      })
      .catch((reason) => {
        console.error('No se pudieron cargar los datos del INEGI para la vista previa', reason)
        setInputYears({})
      })
  }, [rate, mode, entity, year])

  useEffect(() => {
    if (calculatorRates.length > 0 && !calculatorRates.some((item) => item.id === indicatorRateId)) {
      setIndicatorRateId(calculatorRates[0].id)
    }
  }, [calculatorRates, indicatorRateId])

  // Limpiar el resultado al cambiar de modo (evita estado residual).
  useEffect(() => {
    setResult(null)
    setError('')
  }, [mode])

  // En "Consulta INEGI" solo se pueden consultar tasas con soporte de API.
  useEffect(() => {
    if (mode !== 'inegi') return
    if (consultaRates.length === 0) return
    if (!consultaRates.some((item) => item.id === rateId)) {
      setRateId(consultaRates[0].id)
    }
  }, [mode, consultaRates, rateId])

  // En el modo "Consulta INEGI" se consulta el resultado oficial automáticamente.
  useEffect(() => {
    if (mode !== 'inegi' || !rate) return
    void calculate(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rate, mode, entity, year])

  async function calculate(forceInegi = false) {
    if (!rate) return
    setBusy(true)
    setError('')
    setResult(null)
    try {
      // Tasa global de fecundidad: cálculo real con 7 grupos quinquenales.
      if (mode === 'calculadora' && rate.id === 'fecundidad_global') {
        const parsed = tgfRates.map((raw) => number(raw))
        if (parsed.some((value) => value === null)) {
          setError('Captura las 7 tasas específicas por edad para calcular la TGF.')
          return
        }
        const values = parsed as number[]
        const sum = values.reduce((accumulator, current) => accumulator + current, 0)
        const tgf = (5 * sum) / 1000
        const groups = ['15–19', '20–24', '25–29', '30–34', '35–39', '40–44', '45–49']
        const inputs: Record<string, number> = {}
        groups.forEach((group, index) => {
          inputs[`Tasa ${group}`] = values[index]
        })
        setResult({
          rate_id: rate.id,
          entity,
          year: null,
          computed: tgf,
          magnitude: rate.magnitude,
          unit: rate.unit,
          formula: rate.formula,
          input_source: 'user',
          inputs,
          reference: { available: false, year: null, value: null, series: [], source: null },
          comparison: {
            available: false,
            difference: null,
            percent_difference: null,
            relation: null,
            reference_year: null,
            source: null,
          },
          interpretation: 'Cálculo a partir de las tasas específicas por grupo de edad.',
        })
        return
      }

      const useInegi = forceInegi || mode === 'inegi'
      const numeratorValue = number(numerator)
      const denominatorValue = number(denominator)
      const useManualInputs = mode === 'calculadora' && rate.inputs.length > 0
      if (useManualInputs) {
        if (denominatorValue === null || denominatorValue <= 0) {
          setError('El denominador debe ser mayor que cero para calcular la tasa.')
          return
        }
        if (numeratorValue === null) {
          setError('Captura el numerador para realizar el cálculo.')
          return
        }
      }
      setResult(
        await api.calculate({
          rate_id: rate.id,
          entity,
          year: mode === 'inegi' ? year || null : null,
          use_inegi_inputs: useInegi,
          numerator: useManualInputs ? numeratorValue : null,
          denominator: useManualInputs ? denominatorValue : null,
          value: mode === 'calculadora' && rate.inputs.length === 0 ? number(value) : null,
        }),
      )
    } catch (reason) {
      console.error('No se pudo calcular la tasa', reason)
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  async function refreshFromInegi() {
    setBusy(true)
    setError('')
    try {
      setMode('inegi')
      const refreshed = await Promise.allSettled([loadSeries(true), refreshPreview(true)])
      for (const outcome of refreshed) {
        if (outcome.status === 'rejected') {
          console.error('No se pudo refrescar una fuente del INEGI', outcome.reason)
        }
      }
      await calculate(true)
    } catch (reason) {
      console.error('No se pudo actualizar desde el INEGI', reason)
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  async function refreshPreview(forceInegi = false) {
    if (!rate || (!forceInegi && mode !== 'inegi')) return
    const inegiInputs = rate.inputs.filter(
      (item): item is InputSpec & { indicator_key: string } => Boolean(item.indicator_key),
    )
    if (inegiInputs.length === 0) return
    const results = await Promise.all(
      inegiInputs.map((input) => api.series(input.indicator_key, entity, true)),
    )
    const yearsByKey: Record<string, string[]> = {}
    inegiInputs.forEach((input, index) => {
      const item = results[index]
      if (!item) return
      yearsByKey[input.indicator_key] = item.observations.map((observation) => observation.year)
    })
    setInputYears(yearsByKey)
  }

  const recent = series?.observations.slice(0, 6) ?? []

  /** Cambia de pantalla: oculta por completo las demás secciones. */
  const goToSection = useCallback((next: string) => {
    const target: SectionId = VALID_SECTIONS.includes(next as SectionId) ? (next as SectionId) : 'inicio'
    setActiveSection(target)
    if (target === 'causas') setIndicatorRateId(CALCULATOR_RATE_IDS[0])
    if (target === 'normativa') setKnowledgeTopic(NORMATIVA_TOPIC_IDS[0])
    if (window.location.hash !== `#${target}`) {
      window.history.pushState(null, '', `#${target}`)
    }
    document.querySelector('.content')?.scrollTo({ top: 0 })
  }, [])

  const infoCopy =
    activeSection === 'normativa'
      ? {
          eyebrow: 'Sección 02B · Normativa y conceptos clave',
          title: 'NOM-007 y prematuridad',
          intro:
            'Marco normativo de la atención materno-infantil y criterios clínicos de prematurez y bajo peso al nacer.',
        }
      : {
          eyebrow: 'Sección 02A · Causas y determinantes',
          title: 'Causas y determinantes de la salud materno-infantil',
          intro:
            'Qué es cada indicador, cuáles son sus causas principales y qué factores sociales influyen en su evolución.',
        }

  return (
    <>
      <div className="app-shell">
        <SideNav
          active={activeSection}
          open={sidebarOpen}
          onNavigate={(key) => {
            goToSection(key)
            if (window.matchMedia('(max-width: 767px)').matches) {
              setSidebarOpen(false)
            }
          }}
          onClose={() => setSidebarOpen(false)}
          onToggle={() => setSidebarOpen((open) => !open)}
        />

        <div className="content">
          {activeSection === 'inicio' && (
            <div className="view view-inicio" id="inicio">
              <section className="card hero" aria-labelledby="hero-title">
                <div className="hero-copy">
                  <p className="eyebrow">Panel de indicadores · INEGI</p>
                  <h1 id="hero-title">Salud materno e infantil en México</h1>
                  <p className="subtitle">
                    Calcula tasas epidemiológicas con los datos reales del INEGI y explora la base de
                    conocimiento sobre salud materna e infantil.
                  </p>
                  <div className="hero-actions">
                    <button type="button" className="primary" onClick={() => goToSection('calculadora')}>
                      Ir a la Calculadora
                    </button>
                    <button type="button" className="ghost" onClick={() => goToSection('causas')}>
                      Explorar el Conocimiento
                    </button>
                  </div>
                </div>
              </section>

              <BentoGrid onCalculate={() => goToSection('calculadora')} />
            </div>
          )}

          {activeSection === 'calculadora' && (
            <div className="view view-calculadora" id="calculadora">
              <div className="layout">
                <section className="card controls" aria-labelledby="calculadora-title">
                  <div className="calc-head">
                    <div>
                      <p className="eyebrow">Sección 01 · Calculadora epidemiológica</p>
                      <h2 id="calculadora-title">Calculadora de Tasas</h2>
                    </div>
                  </div>

                  <div className="mode-switch" role="group" aria-label="Modo de cálculo">
                    <button
                      type="button"
                      className={mode === 'inegi' ? 'active' : ''}
                      onClick={() => setMode('inegi')}
                    >
                      Consulta INEGI
                    </button>
                    <button
                      type="button"
                      className={mode === 'calculadora' ? 'active' : ''}
                      onClick={() => setMode('calculadora')}
                    >
                      Calculadora
                    </button>
                  </div>

                  <label>
                    <span className="label">Tasa epidemiológica</span>
                    <select value={rateId} onChange={(event) => setRateId(event.target.value)}>
                      {(mode === 'inegi' ? consultaRates : calculatorRates).map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  {mode === 'inegi' && (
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
                          {yearOptions.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}

                  {mode === 'calculadora' && rate && rate.id === 'fecundidad_global' && (
                    <div className="row" style={{ flexWrap: 'wrap' }}>
                      {['15–19', '20–24', '25–29', '30–34', '35–39', '40–44', '45–49'].map((group, index) => (
                        <label key={group} style={{ minWidth: 150 }}>
                          <span className="label">{`Tasa ${group} (por 1,000 mujeres)`}</span>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={tgfRates[index]}
                            onChange={(event) => {
                              const next = [...tgfRates]
                              next[index] = event.target.value
                              setTgfRates(next)
                            }}
                            placeholder="0"
                          />
                          <span className="help">Ingresa el conteo observado.</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {mode === 'calculadora' && rate && rate.id !== 'fecundidad_global' && rate.inputs.length > 0 && (
                    <div className="row">
                      {rate.inputs.map((input) => (
                        <label key={input.key}>
                          <span className="label">{input.label}</span>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={input.key === rate.inputs[0].key ? numerator : denominator}
                            onChange={(event) =>
                              input.key === rate.inputs[0].key
                                ? setNumerator(event.target.value)
                                : setDenominator(event.target.value)
                            }
                            placeholder="0"
                          />
                          <span className="help">Ingresa el conteo observado.</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {mode === 'calculadora' && rate && rate.id !== 'fecundidad_global' && rate.inputs.length === 0 && rate.reference_key && (
                    <label>
                      <span className="label">Valor de la tasa ({rate.unit})</span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={value}
                        onChange={(event) => setValue(event.target.value)}
                        placeholder="0"
                      />
                      <span className="help">Ingresa el conteo observado.</span>
                    </label>
                  )}

                  <div className="button-row">
                    {mode === 'inegi' ? (
                      <button className="primary" onClick={() => void refreshFromInegi()} disabled={busy}>
                        Actualizar desde INEGI
                      </button>
                    ) : (
                      <button className="primary" onClick={() => void calculate()} disabled={busy || !rate}>
                        {busy ? 'Procesando…' : 'Calcular'}
                      </button>
                    )}
                  </div>
                </section>

                <section className="results" aria-live="polite">
                  {error && (
                    <section className="card">
                      <p className="eyebrow">Resultados</p>
                      <p className="error">{error}</p>
                      <p className="muted small">
                        No se pudo completar la consulta al INEGI. Revisa el detalle anterior,
                        la conexión o el token configurado.
                      </p>
                    </section>
                  )}
                  {result && rate ? (
                    <ResultCard
                      key={`${result.rate_id}|${result.year}|${result.computed}`}
                      result={result}
                      rate={rate}
                      official={mode === 'inegi'}
                      entityName={entityName}
                    />
                  ) : error ? null : (
                    <section className="card empty">
                      <p className="eyebrow">Resultados</p>
                      <p>
                        {mode === 'inegi'
                          ? 'Elige una tasa, una entidad y un año. Los datos se obtienen del INEGI.'
                          : 'Elige una tasa y captura los conteos necesarios para calcularla.'}
                      </p>
                    </section>
                  )}

                  {mode === 'inegi' && (
                    <section className="card">
                      <div className="chart-head">
                        <div>
                          <h2>Serie del INEGI</h2>
                          <p className="muted small">
                            {chartLabel}
                            {entityName ? ` · ${entityName}` : ''}
                          </p>
                        </div>
                        <span
                          className={`source ${
                            liveStatus === 'live' ? 'live' : liveStatus === 'fallback' ? 'warn' : ''
                          }`}
                          role="status"
                        >
                          {liveStatus === 'live'
                            ? 'Conectado en vivo • API INEGI'
                            : liveStatus === 'fallback'
                              ? 'Sin conexión en vivo • respaldo local'
                              : 'Conectando con el INEGI…'}
                        </span>
                      </div>
                      {seriesError && <p className="error">No se pudo cargar la serie: {seriesError}</p>}
                      {series?.notice && (
                        <p className="error">
                          No se pudo consultar en vivo: {series.notice}. Se muestra la instantánea
                          local.
                        </p>
                      )}
                      {!series && !seriesError && <p className="muted">Cargando serie del INEGI…</p>}
                      {series && series.observations.length === 0 && (
                        <p className="muted">El INEGI no devolvió observaciones para esta serie.</p>
                      )}
                      {series && series.observations.length > 0 && (
                        <>
                          <SeriesChart observations={series.observations} label={chartLabel} />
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
                  )}
                </section>
              </div>
            </div>
          )}

          {(activeSection === 'causas' || activeSection === 'normativa') && (
            <div className="view view-info" id="conocimiento">
              {activeSection === 'causas' ? (
                <IndicatorExplorer
                  rates={calculatorRates}
                  content={INDICATOR_CONTENT}
                  onCalculate={(selectedRateId) => {
                    setRateId(selectedRateId)
                    goToSection('calculadora')
                  }}
                />
              ) : (
                <InfoSection
                  topics={normativaTopics}
                  activeTopic={knowledgeTopic}
                  onTopicChange={setKnowledgeTopic}
                  eyebrow={infoCopy.eyebrow}
                  title={infoCopy.title}
                  intro={infoCopy.intro}
                />
              )}
              <footer className="app-footer">
                <p>
                  Fuentes: Banco de Indicadores y tabulados interactivos del INEGI; Organización Mundial de la
                  Salud; NOM-007-SSA2-2016.
                </p>
              </footer>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
