import type { KnowledgeTopic } from '../content/knowledge'

interface Props {
  topics: KnowledgeTopic[]
  activeTopic: string
  onTopicChange: (topicId: string) => void
  eyebrow: string
  title: string
  intro: string
}

export default function InfoSection({ topics, activeTopic, onTopicChange, eyebrow, title, intro }: Props) {
  const activeId = topics.some((topic) => topic.id === activeTopic) ? activeTopic : (topics[0]?.id ?? '')
  const topic: KnowledgeTopic | undefined = topics.find((item) => item.id === activeId)

  return (
    <section className="card info-section" aria-labelledby="conocimiento-title">
      <div className="info-section-head">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id="conocimiento-title">{title}</h2>
        <p className="muted">{intro}</p>
      </div>

      <div className="info-tabs" role="tablist" aria-label="Temas de esta pantalla">
        {topics.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`info-tab-${item.id}`}
            aria-selected={activeId === item.id}
            aria-controls={`info-panel-${item.id}`}
            className={`info-tab ${activeId === item.id ? 'active' : ''}`}
            onClick={() => onTopicChange(item.id)}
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
          <div className="info-blocks">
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
        </div>
      ) : (
        <p className="muted">Selecciona un tema para revisar la información.</p>
      )}
    </section>
  )
}
