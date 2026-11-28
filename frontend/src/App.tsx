import { useCallback, useEffect, useMemo, useState } from 'react'
import type {
  CalculationResult,
  Entity,
  Health,
  Observation,
  Rate,
  Series,
} from './api'
import { api } from './api'
import ResultCard from './components/ResultCard'
import SeriesChart from './components/SeriesChart'

type InputMode = 'inegi' | 'counts' | 'value'

const number = (raw: string) => (raw.trim() === '' ? null : Number(raw))

function format(value: number) {
  return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(value)
}

export default function App() {
  const [rates, setRates] = useState<Rate[]>([])
  const [entities, setEntities] = useState<Entity[]>([])
  const [health, setHealth] = useState<Health | null>(null)
  const [rateId, setRateId] = useState('mortalidad_infantil')
  const [entity, setEntity] = useState('00')
  const [year, setYear] = useState('')
  const [mode, setMode] = useState<InputMode>('inegi')
  const [numerator, setNumerator] = useState('')
  const [denominator, setDenominator] = useState('')
  const [value, setValue] = useState('')
  const [series, setSeries] = useState<Series | null>(null)
  const [preview, setPreview] = useState<{ numerator: number; denominator: number; year: string } | null>(null)
  const [result, setResult] = useState<CalculationResult | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const rate = useMemo(
    () => rates.find((item) => item.id === rateId) ?? null,
    [rates, rateId],
  )
  const entityName = entities.find((item) => item.code === entity)?.name ?? ''
  const chartKey = rate?.reference_key ?? rate?.inputs[0]?.indicator_key ?? null

  useEffect(() => {
    void Promise.all([api.health(), api.entities(), api.rates()])
      .then(([healthData, entityData, rateData]) => {
        setHealth(healthData)
        setEntities(entityData)
        setRates(rateData)
      })
      .catch((reason: unknown) => setError(String(reason)))
  }, [])

  useEffect(() => {
    setResult(null)
    setYear('')
    setNumerator('')
    setDenominator('')
    setValue('')
    setPreview(null)
    setMode(rate?.inputs.length ? 'inegi' : 'value')
  }, [rateId, rate?.inputs.length])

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
    if (!rate || mode !== 'inegi' || rate.inputs.length < 2) {
      setPreview(null)
      return
    }
    const [first, second] = rate.inputs
    if (!first.indicator_key || !second.indicator_key) return
    void Promise.all([
      api.series(first.indicator_key, entity),
      api.series(second.indicator_key, entity),
    ])
      .then(([firstSeries, secondSeries]) => {
        const firstObs = findObservation(firstSeries.observations, year)
        const secondObs = findObservation(secondSeries.observations, year)
        if (firstObs && secondObs) {
          setPreview({
            numerator: firstObs.value,
            denominator: secondObs.value,
            year: firstObs.year,
          })
        }
      })
      .catch(() => setPreview(null))
  }, [rate, mode, entity, year])

  useEffect(() => {
    setYear('')
  }, [entity])

  async function calculate() {
    if (!rate) return
    setBusy(true)
    setError('')
    try {
      const counts = mode === 'counts'
      const inegi = mode === 'inegi' && rate.inputs.length > 0
      setResult(
        await api.calculate({
          rate_id: rate.id,
          entity,
          year: year || null,
          use_inegi_inputs: inegi,
          numerator: counts ? number(numerator) : null,
          denominator: counts ? number(denominator) : null,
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
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  async function refreshPreview() {
    if (!rate || mode !== 'inegi' || rate.inputs.length < 2) return
    const [first, second] = rate.inputs
    if (!first.indicator_key || !second.indicator_key) return
    const [firstSeries, secondSeries] = await Promise.all([
      api.series(first.indicator_key, entity, true),
      api.series(second.indicator_key, entity, true),
    ])
    const firstObs = findObservation(firstSeries.observations, year)
    const secondObs = findObservation(secondSeries.observations, year)
    if (firstObs && secondObs) {
      setPreview({ numerator: firstObs.value, denominator: secondObs.value, year: firstObs.year })
    }
  }

  const years = series?.observations.map((item) => item.year) ?? []
  const recent = series?.observations.slice(0, 6) ?? []

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <img src="/family-icon.svg" alt="" />
          <div>
            <strong>Salud · INEGI</strong>
            <span>Materno infantil</span>
          </div>
        </div>

        <nav className="side-nav">
          <a className="active" href="#calculadora">Calculadora</a>
          <a href="#resultados">Resultados</a>
          <a href="#fuentes">Fuentes</a>
        </nav>

        <div className="side-card">
          <img src="/family-icon.svg" alt="Familia" />
          <p>Datos públicos para entender la salud materna e infantil en México.</p>
        </div>

        <p className="side-foot">Información del INEGI</p>
      </aside>

      <div className="content">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Panel de indicadores</p>
            <h1>Tasas de salud materno infantil</h1>
            <p className="subtitle">
              Consulta series reales del INEGI, calcula tus propias tasas y compáralas con la
              referencia oficial.
            </p>
            <div className="hero-actions">
              <a className="primary" href="#calculadora">Abrir calculadora</a>
              <a className="ghost" href="#fuentes">Ver fuentes</a>
            </div>
          </div>
          <img
            className="hero-art"
            src="/maternal-infant-hero.svg"
            alt="Ilustración de una madre con su bebé y un gráfico de indicadores"
          />
        </section>

        <section className="kpis">
          <article className="kpi">
            <span className="kpi-label">Tasas disponibles</span>
            <span className="kpi-value">{health?.rates ?? '—'}</span>
            <span className="kpi-note">Listas para calcular</span>
          </article>
          <article className="kpi">
            <span className="kpi-label">Series del INEGI</span>
            <span className="kpi-value">{health?.indicators ?? '—'}</span>
            <span className="kpi-note">Banco de Indicadores</span>
          </article>
          <article className="kpi">
            <span className="kpi-label">Entidades</span>
            <span className="kpi-value">{entities.length || '—'}</span>
            <span className="kpi-note">Nacional y estatal</span>
          </article>
          <article className="kpi">
            <span className="kpi-label">Estado de datos</span>
            <span className="kpi-value">{series?.source === 'inegi_api' ? 'En vivo' : 'Local'}</span>
            <span className="kpi-note">
              {health?.inegi_snapshot_generated_at
                ? new Date(health.inegi_snapshot_generated_at).toLocaleDateString('es-MX')
                : 'Instantánea incluida'}
            </span>
          </article>
        </section>

        <main className="layout" id="calculadora">
        <section className="card controls">
          <h2>Configura el cálculo</h2>

          <label>
            <span className="label">Tasa</span>
            <select value={rateId} onChange={(event) => setRateId(event.target.value)}>
              {rates.map((item) => (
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

          {rate && rate.inputs.length > 0 && (
            <div className="mode-switch" role="group" aria-label="Modo de entrada">
              <button className={mode === 'inegi' ? 'active' : ''} onClick={() => setMode('inegi')}>
                Datos INEGI
              </button>
              <button className={mode === 'counts' ? 'active' : ''} onClick={() => setMode('counts')}>
                Mis conteos
              </button>
              <button className={mode === 'value' ? 'active' : ''} onClick={() => setMode('value')}>
                Mi valor
              </button>
            </div>
          )}

          {rate && mode === 'inegi' && rate.inputs.length > 0 && (
            <div className="preview">
              <p className="muted small">
                Se usarán las cifras registradas por el INEGI para {entityName || 'la entidad'}.
              </p>
              {preview && (
                <ul>
                  {rate.inputs.map((input, index) => (
                    <li key={input.key}>
                      {input.label}:{' '}
                      <strong>
                        {format(index === 0 ? preview.numerator : preview.denominator)}
                      </strong>
                    </li>
                  ))}
                  <li className="muted small">Año: {preview.year}</li>
                </ul>
              )}
            </div>
          )}

          {rate && mode === 'counts' && (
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

        <section className="results" id="resultados">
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

      {rate && (
        <section className="card info" id="fuentes">
          <h2>Acerca de esta tasa</h2>
          <p>{rate.description}</p>
          <p>
            <span className="label">Fórmula:</span> {rate.formula}
          </p>
          {rate.notes && <p className="muted">{rate.notes}</p>}
          <ul>
            {rate.sources.map((source) => (
              <li key={source}>
                <a href={source} target="_blank" rel="noreferrer">
                  {source}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer>
        <p>
          Fuentes: Banco de Indicadores y tabulados interactivos del INEGI. Las tasas calculadas con
          conteos registrados pueden diferir de los indicadores oficiales por metodología y ajustes
          de subregistro.
        </p>
      </footer>
      </div>
    </div>
  )
}

function findObservation(observations: Observation[], year: string): Observation | undefined {
  if (!year) return observations[0]
  return observations.find((item) => item.year === year) ?? observations[0]
}
