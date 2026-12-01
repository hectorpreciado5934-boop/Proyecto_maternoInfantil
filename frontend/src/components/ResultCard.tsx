import type { CalculationResult, Rate } from '../api'

interface Props {
  result: CalculationResult
  rate: Rate
  official?: boolean
  entityName?: string
}

const format = (value: number) =>
  new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(value)

function inputLabel(rate: Rate, key: string): string {
  if (rate.id === 'mortalidad_materna' && key === 'numerator') {
    return 'Defunciones maternas (estimadas)'
  }
  const direct = rate.inputs.find((item) => item.key === key)
  if (direct) return direct.label
  if (key === 'numerator') return rate.inputs[0]?.label ?? 'Numerador'
  if (key === 'denominator') return rate.inputs[1]?.label ?? 'Denominador'
  return key
}

export default function ResultCard({ result, rate, official = false, entityName }: Props) {
  const sourceLabel =
    result.input_source === 'inegi'
      ? official
        ? 'Dato oficial consultado en el INEGI'
        : 'Cálculo a partir de series del INEGI'
      : 'Cálculo con tus conteos'

  return (
    <section className="card result-card" aria-live="polite">
      <div className="result-head">
        <div>
          <p className="eyebrow">Resultado</p>
          <div className="result-value">{format(result.computed)}</div>
          <p className="result-unit">{result.unit}</p>
        </div>
        <span className={`badge ${official ? 'official' : 'custom'}`}>
          {official ? 'Dato oficial' : 'Cálculo personalizado'}
        </span>
      </div>

      {official && (
        <p className="muted small">
          Entidad: {entityName ?? result.entity} · Año: {result.year ?? '—'} · Fuente: {sourceLabel}
        </p>
      )}

      {Object.keys(result.inputs).length > 0 ? (
        <div className="result-grid">
          <div>
            <span className="label">Datos utilizados</span>
            <ul>
              {Object.entries(result.inputs).map(([key, value]) => (
                <li key={key}>
                  {inputLabel(rate, key)}: <strong>{format(value)}</strong>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <p className="muted small">
          {official ? 'Valor oficial: ' : 'Valor personalizado: '}
          <strong>{format(result.computed)}</strong>
        </p>
      )}
      {rate.notes && <p className="muted small notas">{rate.notes}</p>}
    </section>
  )
}
