import { ODS_OBJECTIVES } from '../content/knowledge'

interface Props {
  mortalityRate: number
  births: number
  birthsYear: string
}

function MetricIcon({ icon }: { icon: 'heart' | 'baby' | 'target' }) {
  const common = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none' as const, 'aria-hidden': true }
  if (icon === 'heart') {
    return (
      <svg {...common}>
        <path
          d="M12 20.8C7 16.9 3.5 13.6 3.5 10a4.5 4.5 0 0 1 8.5-2.6A4.5 4.5 0 0 1 20.5 10c0 3.6-3.5 6.9-8.5 10Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    )
  }
  if (icon === 'baby') {
    return (
      <svg {...common}>
        <path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 8v5l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export default function QuickMetrics({ mortalityRate, births, birthsYear }: Props) {
  const objectives = ODS_OBJECTIVES.slice(0, 1)
  const metrics = [
    {
      icon: 'heart' as const,
      label: 'Razón de Mortalidad Materna',
      value: mortalityRate.toFixed(1),
      unit: 'por cada 100,000 nacidos vivos',
      note: 'Dato oficial vigente del INEGI/CNI',
    },
    {
      icon: 'baby' as const,
      label: 'Nacimientos registrados',
      value: births.toLocaleString('es-MX'),
      unit: `en ${birthsYear || 'el último año'} · INEGI`,
      note: 'Nacidos vivos registrados',
    },
    {
      icon: 'target' as const,
      label: `Meta ${objectives[0]?.code ?? 'ODS'}`,
      value: objectives[0]?.code ?? '3.2',
      unit: objectives[0]?.label ?? 'Objetivo de desarrollo sostenible',
      note: objectives[0]?.description ?? '',
    },
  ]

  return (
    <div className="quick-metrics">
      {metrics.map((metric) => (
        <div className="quick-metric" key={metric.label}>
          <span className="quick-metric-icon">
            <MetricIcon icon={metric.icon} />
          </span>
          <span className="quick-metric-label">{metric.label}</span>
          <span className="quick-metric-value">{metric.value}</span>
          <span className="quick-metric-unit">{metric.unit}</span>
          {metric.note ? <span className="quick-metric-note">{metric.note}</span> : null}
        </div>
      ))}
    </div>
  )
}
