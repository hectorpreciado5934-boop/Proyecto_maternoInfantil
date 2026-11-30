import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CalculationResult, Entity, InputSpec, Observation, Rate, Series } from './api'
import { api } from './api'
import ResultCard from './components/ResultCard'
import SeriesChart from './components/SeriesChart'
import PillNav from './components/PillNav'
import SideNav, { type SideKey } from './components/SideNav'
import BentoGrid from './components/BentoGrid'
import InfoSection from './components/InfoSection'
import {
  CAUSAS_TOPIC_IDS,
  NORMATIVA_TOPIC_IDS,
  topicSection,
  topicsForSection,
} from './content/knowledge'

type InputMode = 'inegi' | 'counts' | 'value'
type SectionId = SideKey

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

const SECTION_ITEMS: { id: SectionId; label: string }[] = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'calculadora', label: 'Calculadora' },
  { id: 'causas', label: 'Causas' },
  { id: 'normativa', label: 'Normativa' },
]

const VALID_SECTIONS: SectionId[] = ['inicio', 'calculadora', 'causas', 'normativa']

function sectionFromHash(hash: string): SectionId {
  const value = hash.replace('#', '')
  if (VALID_SECTIONS.includes(value as SectionId)) return value as SectionId
  if (value === 'conocimiento') return 'causas'
  return 'inicio'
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
  const [series, setSeries] = useState<Series | null>(null)
  const [preview, setPreview] = useState<Record<string, { value: number; year: string }>>({})
  const [inputYears, setInputYears] = useState<Record<string, string[]>>({})
  const [result, setResult] = useState<CalculationResult | null>(null)
  const [error, setError] = useState('')
  const [seriesError, setSeriesError] = useState('')
  const [liveStatus, setLiveStatus] = useState<'checking' | 'live' | 'fallback'>('checking')
  const [busy, setBusy] = useState(false)

  // Único estado de navegación: solo se renderiza la sección activa.
  const [activeSection, setActiveSection] = useState<SectionId>(() => sectionFromHash(window.location.hash))
  const [knowledgeTopic, setKnowledgeTopic] = useState<string>(CAUSAS_TOPIC_IDS[0])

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

  const rate = useMemo(
    () => rates.find((item) => item.id === rateId) ?? null,
    [rates, rateId],
  )
  const entityName = entities.find((item) => item.code === entity)?.name ?? ''
  const calculatorRates = useMemo(
    () => rates.filter((item) => CALCULATOR_RATE_IDS.includes(item.id)),
    [rates],
  )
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
  const autoInputs = useMemo(
    () => rate?.inputs.filter((item) => item.indicator_key) ?? [],
    [rate],
  )
  const manualInputs = useMemo(
    () => rate?.inputs.filter((item) => !item.indicator_key) ?? [],
    [rate],
  )
  const yearOptions = useMemo(() => {
    if (!rate) return []
    const keys = rate.inputs
      .map((item) => item.indicator_key)
      .filter((key): key is string => Boolean(key))
    const lists = keys
      .map((key) => inputYears[key])
      .filter((list): list is string[] => Boolean(list))
    if (lists.length === 0) {
      return (series?.observations ?? []).map((item) => item.year)
    }
    let common = new Set(lists[0])
    for (const list of lists.slice(1)) {
      const next = new Set(list)
      common = new Set([...common].filter((year) => next.has(year)))
    }
    const values = common.size > 0 ? [...common] : lists[0]
    return [...new Set(values)].sort((a, b) => b.localeCompare(a))
  }, [rate, inputYears, series])
  const infoTopics = topicsForSection(activeSection === 'normativa' ? 'normativa' : 'causas')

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

  useEffect(() => {
    setResult(null)
    setError('')
    setYear('')
    setNumerator('')
    setDenominator('')
    setValue('')
    setPreview({})
    setInputYears({})
    setSeriesError('')
    setLiveStatus('checking')
    setMode(rate && (rate.inputs.length > 0 || rate.reference_key) ? 'inegi' : 'value')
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
      setPreview({})
      setInputYears({})
      return
    }
    const inegiInputs = rate.inputs.filter(
      (item): item is InputSpec & { indicator_key: string } => Boolean(item.indicator_key),
    )
    if (inegiInputs.length === 0) {
      setPreview({})
      setInputYears({})
      return
    }
    void Promise.all(
      inegiInputs.map((input) =>
        api.series(input.indicator_key, entity).then((item) => ({ key: input.key, item })),
      ),
    )
      .then((results) => {
        const updates: Record<string, { value: number; year: string }> = {}
        const yearsByKey: Record<string, string[]> = {}
        for (const { key, item } of results) {
          yearsByKey[key] = item.observations.map((observation) => observation.year)
          const observation = findObservation(item.observations, year)
          if (observation) updates[key] = { value: observation.value, year: observation.year }
        }
        setPreview(updates)
        setInputYears(yearsByKey)
      })
      .catch((reason) => {
        console.error('No se pudieron cargar los datos del INEGI para la vista previa', reason)
        setPreview({})
        setInputYears({})
      })
  }, [rate, mode, entity, year])

  async function calculate(forceInegi = false) {
    if (!rate) return
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const useInegi = forceInegi || mode === 'inegi'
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
    const results = await Promise.all(
      inegiInputs.map((input) => api.series(input.indicator_key, entity, true)),
    )
    const updates: Record<string, { value: number; year: string }> = {}
    const yearsByKey: Record<string, string[]> = {}
    inegiInputs.forEach((input, index) => {
      const item = results[index]
      if (!item) return
      yearsByKey[input.key] = item.observations.map((observation) => observation.year)
      const observation = findObservation(item.observations, year)
      if (observation) updates[input.key] = { value: observation.value, year: observation.year }
    })
    setPreview(updates)
    setInputYears(yearsByKey)
  }

  const recent = series?.observations.slice(0, 6) ?? []
  const directObservation = series ? findObservation(series.observations, year) : undefined

  /** Cambia de pantalla: oculta por completo las demás secciones. */
  const goToSection = useCallback((next: string) => {
    const target: SectionId = VALID_SECTIONS.includes(next as SectionId) ? (next as SectionId) : 'inicio'
    setActiveSection(target)
    if (target === 'causas') setKnowledgeTopic(CAUSAS_TOPIC_IDS[0])
    if (target === 'normativa') setKnowledgeTopic(NORMATIVA_TOPIC_IDS[0])
    if (window.location.hash !== `#${target}`) {
      window.history.pushState(null, '', `#${target}`)
    }
    document.querySelector('.content')?.scrollTo({ top: 0 })
  }, [])

  const goToTopic = useCallback(
    (topicId: string) => {
      setKnowledgeTopic(topicId)
      goToSection(topicSection(topicId))
    },
    [goToSection],
  )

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
            'Causas principales de mortalidad materna según el INEGI y determinantes sociales según la OMS.',
        }

  return (
    <>
      <PillNav
        items={SECTION_ITEMS}
        active={activeSection}
        onNavigate={goToSection}
        onNavigateTopic={goToTopic}
      />
      <div className="app-shell">
        <SideNav active={activeSection} onNavigate={goToSection} />

        <div className="content">
          {activeSection === 'inicio' && (
            <div className="view view-inicio" id="inicio">
              <section className="hero card" aria-labelledby="hero-title">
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
                        {yearOptions.map((item) => (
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

                  {rate && (rate.inputs.length > 0 || rate.reference_key) && (
                    <div className="mode-switch" role="group" aria-label="Modo de entrada">
                      {(rate.inputs.some((item) => item.indicator_key) || rate.reference_key) && (
                        <button
                          className={mode === 'inegi' ? 'active' : ''}
                          onClick={() => setMode('inegi')}
                        >
                          Datos INEGI
                        </button>
                      )}
                      {rate.inputs.length > 0 && (
                        <button
                          className={mode === 'counts' ? 'active' : ''}
                          onClick={() => setMode('counts')}
                        >
                          Mis conteos
                        </button>
                      )}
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
                        {entityName ? `Entidad: ${entityName}. ` : ''}
                        {autoInputs.length > 0
                          ? `Datos del INEGI: ${autoInputs.map((item) => item.label).join(', ')}.`
                          : ''}
                        {manualInputs.length > 0
                          ? ` Captura manual: ${manualInputs.map((item) => item.label).join(', ')}.`
                          : ''}
                      </p>
                      {rate.inputs.map((input) =>
                        input.indicator_key ? (
                          <div className="preview-row" key={input.key}>
                            <span>{input.label}</span>
                            <strong>
                              {preview[input.key] ? format(preview[input.key].value) : '—'}
                            </strong>
                            {preview[input.key] ? (
                              <span className="muted small">Año: {preview[input.key].year}</span>
                            ) : null}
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

                  {rate && mode === 'inegi' && rate.inputs.length === 0 && rate.reference_key && (
                    <div className="preview">
                      <p className="muted small">
                        {entityName ? `Entidad: ${entityName}. ` : ''}
                        Se usará el valor publicado por el INEGI.
                      </p>
                      <div className="preview-row">
                        <span>{rate.name}</span>
                        <strong>
                          {directObservation ? format(directObservation.value) : '—'}
                        </strong>
                        {directObservation ? (
                          <span className="muted small">Año: {directObservation.year}</span>
                        ) : null}
                      </div>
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
                    <ResultCard result={result} rate={rate} />
                  ) : error ? null : (
                    <section className="card empty">
                      <p className="eyebrow">Resultados</p>
                      <p>Elige una tasa y una entidad. Los datos se obtienen de servicios públicos del INEGI.</p>
                    </section>
                  )}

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
                    {seriesError && (
                      <p className="error">No se pudo cargar la serie: {seriesError}</p>
                    )}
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
                </section>
              </div>
            </div>
          )}

          {(activeSection === 'causas' || activeSection === 'normativa') && (
            <div className="view view-info" id="conocimiento">
              <InfoSection
                topics={infoTopics}
                activeTopic={knowledgeTopic}
                onTopicChange={setKnowledgeTopic}
                eyebrow={infoCopy.eyebrow}
                title={infoCopy.title}
                intro={infoCopy.intro}
              />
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

function findObservation(observations: Observation[], year: string): Observation | undefined {
  if (!year) return observations[0]
  return observations.find((item) => item.year === year)
}
