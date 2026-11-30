export type SideIcon = 'home' | 'calculator' | 'causes' | 'norm'

export type SideKey = 'inicio' | 'calculadora' | 'causas' | 'normativa'

export interface SideItem {
  key: SideKey
  label: string
  icon: SideIcon
}

export const SIDE_ITEMS: SideItem[] = [
  { key: 'inicio', label: 'Inicio / Vista General', icon: 'home' },
  { key: 'calculadora', label: 'Calculadora de Tasas', icon: 'calculator' },
  { key: 'causas', label: 'Causas Comunes y Determinantes', icon: 'causes' },
  { key: 'normativa', label: 'Normativa y Conceptos Clave', icon: 'norm' },
]

interface Props {
  active: SideKey
  onNavigate: (key: SideKey) => void
}

function Icon({ icon }: { icon: SideIcon }) {
  const common = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none' as const, 'aria-hidden': true }
  if (icon === 'home') {
    return (
      <svg {...common}>
        <path
          d="M3.5 10.5a2 2 0 0 1 2-2h3.2l1.6-2.4a1 1 0 0 1 1.6 0l1.8 2.4H18a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    )
  }
  if (icon === 'calculator') {
    return (
      <svg {...common}>
        <rect x="5" y="3" width="14" height="18" rx="3.5" stroke="currentColor" strokeWidth="1.8" />
        <rect x="8" y="7" width="8" height="3" rx="1" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8.5 13h7M8.5 17h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }
  if (icon === 'causes') {
    return (
      <svg {...common}>
        <path d="M4 14v-2a8 8 0 0 1 16 0v2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="12" cy="14" r="3.5" stroke="currentColor" strokeWidth="1.8" />
        <path d="M8 20h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <rect x="5" y="3" width="14" height="18" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export default function SideNav({ active, onNavigate }: Props) {
  return (
    <aside className="sidebar" aria-label="Navegación lateral">
      <div className="side-scroll">
        {SIDE_ITEMS.map((item) => {
          const isActive = active === item.key
          return (
            <button
              key={item.key}
              type="button"
              className={`side-item ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate(item.key)}
              aria-current={isActive ? 'true' : undefined}
            >
              <span className="side-icon">
                <Icon icon={item.icon} />
              </span>
              <span className="side-label">{item.label}</span>
            </button>
          )
        })}
      </div>
      <p className="side-foot">Base oficial INEGI · OMS</p>
    </aside>
  )
}
