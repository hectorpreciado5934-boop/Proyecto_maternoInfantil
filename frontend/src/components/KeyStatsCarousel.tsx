import { useCallback, useEffect, useRef, useState } from 'react'
import type { CarouselFact } from '../content/knowledge'

const AUTOPLAY_MS = 7000

interface Props {
  facts: CarouselFact[]
}

export default function KeyStatsCarousel({ facts }: Props) {
  const [index, setIndex] = useState(0)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  const go = useCallback(
    (next: number) => {
      setIndex((facts.length === 0 ? 0 : (next + facts.length) % facts.length))
    },
    [facts.length],
  )

  useEffect(() => {
    if (facts.length < 2) return
    timer.current = setInterval(() => setIndex((current) => (current + 1) % facts.length), AUTOPLAY_MS)
    return () => {
      if (timer.current) clearInterval(timer.current)
    }
  }, [facts.length])

  if (facts.length === 0) {
    return <p className="muted">No hay datos curiosos disponibles.</p>
  }

  const fact = facts[index]

  return (
    <div className="carousel">
      <div className="carousel-viewport" key={fact.id}>
        <p className="eyebrow">{fact.kicker}</p>
        <p className="carousel-value">{fact.value}</p>
        <p className="carousel-unit">{fact.unit}</p>
        <p className="carousel-note">{fact.note}</p>
        <span className="source">{fact.source}</span>
      </div>
      <div className="carousel-controls">
        <button type="button" className="carousel-arrow" onClick={() => go(index - 1)} aria-label="Dato anterior">
          ←
        </button>
        <div className="carousel-dots" role="tablist" aria-label="Datos curiosos">
          {facts.map((item, position) => (
            <button
              key={item.id}
              type="button"
              className={`carousel-dot ${position === index ? 'active' : ''}`}
              onClick={() => go(position)}
              aria-label={`Ir al dato: ${item.kicker}`}
            />
          ))}
        </div>
        <button type="button" className="carousel-arrow" onClick={() => go(index + 1)} aria-label="Dato siguiente">
          →
        </button>
      </div>
    </div>
  )
}
