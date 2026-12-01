import { useState } from 'react'
import type { Rate } from '../api'
import type { IndicatorContent } from '../content/knowledge'

interface Props {
  rates: Rate[]
  content: IndicatorContent[]
  onCalculate?: (rateId: string) => void
}

const ICONS: Record<string, string> = {
  mortalidad_infantil: '👶',
  mortalidad_materna: '❤️',
  natalidad: '📊',
  fecundidad_global: '🌱',
  mortalidad_neonatal: '🍼',
  mortalidad_niñez: '🧒',
}

export default function IndicatorExplorer({ rates, content, onCalculate }: Props) {
  const [flippedIndex, setFlippedIndex] = useState<number | null>(null)

  return (
    <section className="card info-section" aria-labelledby="conocimiento-title">
      <div className="info-section-head">
        <p className="eyebrow">Sección 02A · Causas y determinantes</p>
        <h2 id="conocimiento-title">Causas y determinantes de la salud materno-infantil</h2>
        <p className="muted">
          Explora cada indicador: qué es, cuáles son sus causas principales y qué factores sociales
          influyen. Haz clic en una tarjeta para ver el detalle.
        </p>
      </div>

      <div className="flip-grid">
        {rates.map((rate, index) => {
          const entry = content.find((item) => item.rateId === rate.id)
          const flipped = flippedIndex === index
          return (
            <div
              key={rate.id}
              className={`flip-card ${flipped ? 'flipped' : ''}`}
              onClick={() => setFlippedIndex(flipped ? null : index)}
            >
              <div className="flip-card-inner">
                <div className="flip-card-front">
                  <span className="flip-icon" aria-hidden="true">
                    {ICONS[rate.id] ?? '📌'}
                  </span>
                  <h3 className="flip-title">{rate.name}</h3>
                  <p className="flip-pop">{entry?.populationLabel ?? 'Población de referencia'}</p>
                  <span className="flip-hint" aria-hidden="true">
                    ↺
                  </span>
                </div>
                <div className="flip-card-back">
                  <h3 className="flip-back-title">{rate.name}</h3>
                  {entry?.populationLabel && (
                    <p className="flip-back-subtitle">{entry.populationLabel}</p>
                  )}
                  {entry && (
                    <>
                      <div className="flip-section">
                        <h4>¿Qué es?</h4>
                        <p>{entry.definition}</p>
                      </div>
                      <div className="flip-section">
                        <h4>Causas principales</h4>
                        <ul>
                          {entry.causes.map((cause) => (
                            <li key={cause}>{cause}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="flip-section">
                        <h4>Factores sociales</h4>
                        <ul>
                          {entry.socialFactors.map((factor) => (
                            <li key={factor}>{factor}</li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}
                  <button
                    type="button"
                    className="flip-cta"
                    onClick={(event) => {
                      event.stopPropagation()
                      onCalculate?.(rate.id)
                    }}
                  >
                    Calcular Tasa →
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
