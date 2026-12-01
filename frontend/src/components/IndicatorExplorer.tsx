import type { Rate } from '../api'
import type { IndicatorContent } from '../content/knowledge'

interface Props {
  rates: Rate[]
  content: IndicatorContent[]
  selectedRateId: string
  onRateChange: (rateId: string) => void
}

export default function IndicatorExplorer({
  rates,
  content,
  selectedRateId,
  onRateChange,
}: Props) {
  const selected = rates.find((item) => item.id === selectedRateId) ?? rates[0] ?? null
  const entry = content.find((item) => item.rateId === selected?.id) ?? null

  return (
    <section className="card info-section" aria-labelledby="conocimiento-title">
      <div className="info-section-head">
        <p className="eyebrow">Sección 02A · Causas y determinantes</p>
        <h2 id="conocimiento-title">Causas y determinantes de la salud materno-infantil</h2>
        <p className="muted">
          Qué es cada indicador, cuáles son sus causas principales y qué factores sociales influyen en
          su evolución.
        </p>
      </div>

      <label className="indicator-select">
        <span className="label">Tasa epidemiológica</span>
        <select value={selected?.id ?? ''} onChange={(event) => onRateChange(event.target.value)}>
          {rates.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>

      {selected && entry ? (
        <div className="info-blocks indicator-blocks">
          <div className="info-block">
            <h4>¿Qué es?</h4>
            <p>{entry.definition}</p>
          </div>
          <div className="info-block">
            <h4>Causas principales</h4>
            <ul>
              {entry.causes.map((cause) => (
                <li key={cause}>{cause}</li>
              ))}
            </ul>
          </div>
          <div className="info-block">
            <h4>Factores sociales</h4>
            <ul>
              {entry.socialFactors.map((factor) => (
                <li key={factor}>{factor}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <p className="muted">Selecciona una tasa para revisar su información.</p>
      )}
    </section>
  )
}
