import type { CalculationResult, InputSpec, Rate } from '../api'

interface Props {
  result: CalculationResult
  rate: Rate
}

const format = (value: number) =>
  new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(value)

const relationLabel: Record<string, string> = {
  above: 'Por encima del dato INEGI',
  below: 'Por debajo del dato INEGI',
  equal: 'Igual al dato INEGI',
}

function inputLabel(rate: Rate, key: string): string {
  const input: InputSpec | undefined = rate.inputs.find((item) => item.key === key)
  return input?.label ?? (key === 'numerator' ? 'Numerador' : 'Denominador')
}

export default function ResultCard({ result, rate }: Props) {
  const relation = result.comparison.relation ?? 'pending'
  const hasInputs = Object.keys(result.inputs).length > 0

  return (
    <section className="card result-card" aria-live="polite">
      <div className="result-head">
        <div>
          <p className="eyebrow">Resultado</p>
          <div className="result-value">{format(result.computed)}</div>
          <p className="result-unit">{result.unit}</p>
        </div>
        <span className={`badge ${relation}`}>{relationLabel[relation] ?? 'Sin referencia'}</span>
      </div>

      {result.year && (
        <p className="muted small">
          Año: {result.year} · Fuente de los datos:{' '}
          {result.input_source === 'inegi' ? 'INEGI' : 'captura manual'}
        </p>
      )}

      <div className="result-grid">
        <div>
          <span className="label">Fórmula</span>
          <p>{result.formula}</p>
        </div>
        <div>
          <span className="label">Datos utilizados</span>
          {hasInputs ? (
            <ul>
              {Object.entries(result.inputs).map(([key, value]) => (
                <li key={key}>
                  {inputLabel(rate, key)}: <strong>{format(value)}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Valor ingresado: <strong>{format(result.computed)}</strong>
            </p>
          )}
        </div>
      </div>

      <div className="reference-box">
        <span className="label">Referencia INEGI</span>
        {result.reference.available ? (
          <>
            <p>
              <strong>{format(result.reference.value ?? 0)}</strong> {result.unit}
              {result.reference.year ? ` · ${result.reference.year}` : ''}
            </p>
            <p className="muted small">{result.reference.source}</p>
            {result.comparison.percent_difference !== null && (
              <p className="muted small">
                Diferencia: {format(result.comparison.percent_difference)}% (
                {format(result.comparison.difference ?? 0)} unidades)
              </p>
            )}
          </>
        ) : (
          <p className="muted">No hay valor de referencia para esta tasa.</p>
        )}
      </div>

      <p className="interpretation">{result.interpretation}</p>
      {rate.notes && <p className="muted small notas">{rate.notes}</p>}
    </section>
  )
}
