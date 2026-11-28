import type { Observation } from '../api'

interface Props {
  observations: Observation[]
  label: string
}

export default function SeriesChart({ observations, label }: Props) {
  const data = [...observations].reverse()
  if (data.length === 0) {
    return <p className="muted">Sin observaciones disponibles.</p>
  }

  const width = 560
  const height = 190
  const padding = 32
  const values = data.map((item) => item.value)
  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)
  const spread = rawMax - rawMin || Math.abs(rawMax) || 1
  const min = rawMin - spread * 0.1
  const max = rawMax + spread * 0.1

  const x = (index: number) =>
    padding + (index * (width - padding * 2)) / Math.max(data.length - 1, 1)
  const y = (value: number) =>
    height - padding - ((value - min) / (max - min)) * (height - padding * 2)
  const points = data.map((item, index) => `${x(index)},${y(item.value)}`).join(' ')

  return (
    <div className="chart">
      <div className="chart-head">
        <span>{label}</span>
        <span className="muted">
          {data[0].year} – {data[data.length - 1].year}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Serie: ${label}`}>
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} className="axis" />
        <line x1={padding} y1={padding} x2={padding} y2={height - padding} className="axis" />
        <polyline points={points} className="line" />
        {data.map((item, index) => (
          <circle key={item.year} cx={x(index)} cy={y(item.value)} r="2.5" className="dot" />
        ))}
        <text x={padding} y={height - 8} className="tick">
          {data[0].year}
        </text>
        <text x={width - padding} y={height - 8} textAnchor="end" className="tick">
          {data[data.length - 1].year}
        </text>
        <text x={4} y={padding + 4} className="tick">
          {rawMax.toFixed(1)}
        </text>
        <text x={4} y={height - padding} className="tick">
          {rawMin.toFixed(1)}
        </text>
      </svg>
    </div>
  )
}
