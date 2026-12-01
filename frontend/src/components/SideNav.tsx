export type SideIcon = 'home' | 'calculator' | 'causas' | 'norm'

export type SideKey = 'inicio' | 'calculadora' | 'causas' | 'normativa'

export interface SideItem {
  key: SideKey
  label: string
  icon: SideIcon
}

export const SIDE_ITEMS: SideItem[] = [
  { key: 'inicio', label: 'Inicio', icon: 'home' },
  { key: 'calculadora', label: 'Calculadora', icon: 'calculator' },
  { key: 'causas', label: 'Causas', icon: 'causas' },
  { key: 'normativa', label: 'Normativa', icon: 'norm' },
]

interface Props {
  active: SideKey
  onNavigate: (key: SideKey) => void
  open?: boolean
  onClose?: () => void
  onToggle?: () => void
}

function Icon({ icon }: { icon: SideIcon }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none' as const,
    'aria-hidden': true,
  }
  if (icon === 'home') {
    return (
      <svg {...common}>
        <path
          d="M4 10.6 12 4l8 6.6V19a1.6 1.6 0 0 1-1.6 1.6h-3.9v-5.2H9.5v5.2H5.6A1.6 1.6 0 0 1 4 19z"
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
  if (icon === 'causas') {
    return (
      <svg {...common}>
        <path d="M4 19.5V4.5M4 19.5h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path
          d="m7.5 15.5 3.2-4.2 3 2 3.8-5.6"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path
        d="M7 3.5h7.4L19 8.1v11a1.4 1.4 0 0 1-1.4 1.4H7a1.4 1.4 0 0 1-1.4-1.4v-14A1.4 1.4 0 0 1 7 3.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M14 3.8V8h4.2M9 12h6M9 15.5h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function HeartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 20.5c-5-3.7-8.5-7-8.5-10.5a4.5 4.5 0 0 1 8.5-2.2 4.5 4.5 0 0 1 8.5 2.2c0 3.5-3.5 6.8-8.5 10.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function SideNav({ active, onNavigate, open = true, onClose, onToggle }: Props) {
  const activeIndex = Math.max(
    0,
    SIDE_ITEMS.findIndex((item) => item.key === active),
  )

  return (
    <>
      <div className="side-topbar">
        <div className="side-topbar-left">
          <button
            type="button"
            className="hamburger"
            onClick={onToggle}
            aria-label="Abrir menú lateral"
            aria-expanded={open}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 6h16M4 12h16M4 18h16"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </button>
          <span className="side-topbar-heart" aria-hidden="true">
            <HeartIcon />
          </span>
          <span className="side-topbar-title">Salud Materno Infantil</span>
        </div>
        <button type="button" className="side-topbar-calculate" onClick={() => onNavigate('calculadora')}>
          <span>Calcular</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M5 12h13M13 6l6 6-6 6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {open && <div className="side-scrim" onClick={onClose} aria-hidden="true" />}

      <aside className={`sidebar ${open ? '' : 'closed'}`} aria-label="Navegación principal">
        <button type="button" className="side-close" onClick={onClose} aria-label="Cerrar menú lateral">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>
        <button
          type="button"
          className="side-brand"
          onClick={() => onNavigate('inicio')}
          aria-label="Ir al inicio"
        >
          <span className="side-brand-mark" aria-hidden="true">
            <HeartIcon />
          </span>
          <span className="side-brand-copy">
            <strong>Salud Materno Infantil</strong>
            <small>Indicadores INEGI • OMS</small>
          </span>
        </button>

        <nav className="side-nav" aria-label="Secciones">
          <p className="side-nav-label">Menú</p>
          <div className="side-links">
            <span className="side-pill" style={{ top: `${activeIndex * 40}px` }} aria-hidden="true" />
            {SIDE_ITEMS.map((item) => {
              const isActive = active === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`side-link ${isActive ? 'active' : ''}`}
                  onClick={() => onNavigate(item.key)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className="side-link-icon">
                    <Icon icon={item.icon} />
                  </span>
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        </nav>

        <div className="side-footer">
          <button type="button" className="side-cta" onClick={() => onNavigate('calculadora')}>
            <span>Calcular Tasa</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M5 12h13M13 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </aside>
    </>
  )
}
