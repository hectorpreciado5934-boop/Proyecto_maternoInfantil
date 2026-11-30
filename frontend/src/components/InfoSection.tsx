import { useState } from 'react'
import { KNOWLEDGE_TOPICS, type KnowledgeTopic } from '../content/knowledge'

interface Props {
  activeTopic: string
  onTopicChange: (topicId: string) => void
}

export default function InfoSection({ activeTopic, onTopicChange }: Props) {
  const [internalTopic, setInternalTopic] = useState(KNOWLEDGE_TOPICS[0]?.id ?? '')
  const activeId = activeTopic || internalTopic
  const topic: KnowledgeTopic | undefined = KNOWLEDGE_TOPICS.find((item) => item.id === activeId)

  function selectTopic(id: string) {
    setInternalTopic(id)
    onTopicChange(id)
  }

  return (
    <section className="card info-section" id="conocimiento" aria-labelledby="conocimiento-title">
      <div className="info-section-head">
        <div>
          <p className="eyebrow">Sección 02 · Base de Conocimiento</p>
          <h2 id="conocimiento-title">Información y guía materno-infantil</h2>
          <p className="muted">
            Contenido riguroso sobre salud materna e infantil: causas, determinantes, prematuridad y
            marco normativo.
          </p>
        </div>
      </div>

      <div className="info-tabs" role="tablist" aria-label="Temas de la base de conocimiento">
        {KNOWLEDGE_TOPICS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`info-tab-${item.id}`}
            aria-selected={activeId === item.id}
            aria-controls={`info-panel-${item.id}`}
            className={`info-tab ${activeId === item.id ? 'active' : ''}`}
            onClick={() => selectTopic(item.id)}
          >
            {item.shortTitle}
          </button>
        ))}
      </div>

      {topic ? (
        <div
          className="info-panel"
          id={`info-panel-${topic.id}`}
          role="tabpanel"
          aria-labelledby={`info-tab-${topic.id}`}
        >
          <h3>{topic.title}</h3>
          {topic.blocks.map((block, index) => (
            <div className="info-block" key={`${topic.id}-block-${index}`}>
              {block.heading ? <h4>{block.heading}</h4> : null}
              {block.paragraphs?.map((paragraph, i) => <p key={`p-${i}`}>{paragraph}</p>)}
              {block.bullets ? (
                <ul>
                  {block.bullets.map((bullet, i) => (
                    <li key={`b-${i}`}>{bullet}</li>
                  ))}
                </ul>
              ) : null}
              {block.callout ? <p className="info-callout">{block.callout}</p> : null}
            </div>
          ))}
        </div>
      ) : (
        <p className="muted">Selecciona un tema para revisar la información.</p>
      )}
    </section>
  )
}
