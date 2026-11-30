import { INEGI_FACTS } from '../content/knowledge'
import KeyStatsCarousel from './KeyStatsCarousel'
import QuickMetrics from './QuickMetrics'
import CtaCard from './CtaCard'

interface Props {
  onCalculate: () => void
}

export default function BentoGrid({ onCalculate }: Props) {
  return (
    <div className="bento" aria-label="Resumen y datos clave">
      <section className="card bento-card bento-carousel" aria-label="Datos curiosos del INEGI">
        <div className="bento-card-head">
          <p className="eyebrow">Datos curiosos</p>
          <h3>Datos clave del INEGI</h3>
        </div>
        <KeyStatsCarousel facts={INEGI_FACTS} />
      </section>

      <section className="card bento-card bento-metrics" aria-label="Métricas rápidas">
        <div className="bento-card-head">
          <p className="eyebrow">Métricas rápidas</p>
          <h3>Cifras clave</h3>
        </div>
        <QuickMetrics mortalityRate={38.2} births={1678532} birthsYear="2025" />
      </section>

      <section className="card bento-card bento-cta" aria-label="Llamado a la acción">
        <CtaCard onCalculate={onCalculate} />
      </section>
    </div>
  )
}
