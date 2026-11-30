export interface PillNavItem {
  id: string
  label: string
}

interface Props {
  items: PillNavItem[]
  active: string
  onNavigate: (id: string) => void
}

export default function PillNav({ items, active, onNavigate }: Props) {
  return (
    <nav className="pill-nav" aria-label="Secciones de la aplicación">
      <div className="pill-nav-inner">
        {items.map((item) => (
          <a
            key={item.id}
            className={`pill-link ${active === item.id ? 'active' : ''}`}
            href={`#${item.id}`}
            onClick={(event) => {
              event.preventDefault()
              onNavigate(item.id)
            }}
            aria-current={active === item.id ? 'true' : undefined}
          >
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  )
}
