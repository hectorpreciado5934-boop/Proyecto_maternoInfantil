import { useState } from 'react'
import { KNOWLEDGE_TOPICS } from '../content/knowledge'

export interface PillNavItem {
  id: string
  label: string
}

interface Props {
  items: PillNavItem[]
  active: string
  onNavigate: (id: string) => void
  onNavigateTopic: (topicId: string) => void
}

export default function PillNav({ items, active, onNavigate, onNavigateTopic }: Props) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')

  const matches = KNOWLEDGE_TOPICS.filter((topic) =>
    `${topic.title} ${topic.shortTitle}`.toLocaleLowerCase('es').includes(query.toLocaleLowerCase('es').trim()),
  )

  function selectTopic(topicId: string) {
    onNavigateTopic(topicId)
    setSearchOpen(false)
    setQuery('')
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button type="button" className="brand" onClick={() => onNavigate('inicio')} aria-label="Ir al inicio">
          <span className="brand-mark" aria-hidden="true">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 20.5c-5-3.7-8.5-7-8.5-10.5a4.5 4.5 0 0 1 8.5-2.2 4.5 4.5 0 0 1 8.5 2.2c0 3.5-3.5 6.8-8.5 10.5Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="brand-name">Salud Materno Infantil</span>
        </button>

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
                aria-current={active === item.id ? 'page' : undefined}
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>

        <div className="topbar-actions">
          <button
            type="button"
            className={`icon-button ${searchOpen ? 'active' : ''}`}
            onClick={() => setSearchOpen((open) => !open)}
            aria-label="Buscar en la base de conocimiento"
            aria-expanded={searchOpen}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.8" />
              <path d="m15.5 15.5 4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
          <button type="button" className="top-action" onClick={() => onNavigate('calculadora')}>
            Calcular
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="search-panel" role="search">
          <label className="search-field">
            <span className="label">Buscar tema</span>
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Ej. preeclampsia, NOM-007, determinantes…"
            />
          </label>
          <div className="search-results">
            {matches.length === 0 ? (
              <p className="muted small">Sin resultados para “{query}”.</p>
            ) : (
              matches.map((topic) => (
                <button key={topic.id} type="button" onClick={() => selectTopic(topic.id)}>
                  <span>{topic.shortTitle}</span>
                  <small>{topic.title}</small>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </header>
  )
}
