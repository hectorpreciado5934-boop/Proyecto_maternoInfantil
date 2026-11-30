export type KnowledgeIcon = 'causes' | 'determinants' | 'premature' | 'norm'

export interface KnowledgeBlock {
  heading?: string
  paragraphs?: string[]
  bullets?: string[]
  callout?: string
}

export interface KnowledgeTopic {
  id: string
  title: string
  shortTitle: string
  icon: KnowledgeIcon
  blocks: KnowledgeBlock[]
}

export const ODS_OBJECTIVES = [
  {
    code: '3.2',
    label: 'ODS 3.2',
    description: 'Terminar con las muertes evitables de recién nacidos y niños menores de 5 años.',
  },
  {
    code: '3.1',
    label: 'ODS 3.1',
    description: 'Terminar con las muertes evitables de recién nacidos dentro del primer mes de vida.',
  },
  {
    code: '3.8',
    label: 'ODS 3.8',
    description: 'Garantizar una salud sexual y reproductiva integral, equitativa y accesible.',
  },
]

export const KNOWLEDGE_TOPICS: KnowledgeTopic[] = [
  {
    id: 'causas-mortalidad-materna',
    title: 'Causas principales de mortalidad materna (INEGI)',
    shortTitle: 'Causas de la muerte materna',
    icon: 'causes',
    blocks: [
      {
        paragraphs: [
          'La mortalidad materna se refiere a la muerte de una mujer por complicaciones del embarazo, parto o puerperio, durante el proceso reproductivo. El INEGI la expone a través de la razón de mortalidad materna, calculada como defunciones maternas por cada 100 000 nacidos vivos, y que en México alcanzó 38.2 muertes por cada 100 000 nacidos vivos en 2022.',
        ],
      },
      {
        heading: 'Causas obstétricas directas',
        paragraphs: [
          'Son las complicaciones asociadas al propio proceso fisiológico del embarazo y el parto:',
        ],
        bullets: [
          'Hemorragia obstétrica: principal causa de muerte materna; puede ocurrir al inicio, durante o después del parto.',
          'Enfermedad hipertensiva del embarazo (preeclampsia y eclampsia): complicaciones vasculares que afectan la madre.',
        ],
      },
      {
        heading: 'Complicaciones del puerperio',
        paragraphs: [
          'Aproximadamente la segunda parte de las muertes maternas ocurre en el puerperio, por complicaciones no evitables en el manejo clínico:',
        ],
        bullets: [
          'Aborto: causa obstétrica y ginecológica que pone en riesgo la vida materna.',
          'Complicaciones del puerperio (sepsis, hemorragias postparto): infecciones y hemorragias tras el parto.',
        ],
      },
      {
        heading: 'Causas directas vs. indirectas',
        paragraphs: [
          'La clasificación obstétrica permite diferenciar las complicaciones directas (relacionadas con el embarazo y parto) de las indirectas (no obstétricas, como cardiopatías o trastornos metabólicos de base). Ambas configuran el perfil de riesgo materno.',
        ],
        callout:
          'En México, la razón de mortalidad materna calculada por el INEGI (38.2 por 100 000 nacidos vivos en 2022) se deriva de la búsqueda intencionada de muertes maternas y de la reclasificación de las causas, por lo que puede diferir del conteo administrativo directo.',
      },
    ],
  },
  {
    id: 'determinantes-salud',
    title: 'Determinantes sociales de la salud (OMS)',
    shortTitle: 'Determinantes sociales',
    icon: 'determinants',
    blocks: [
      {
        paragraphs: [
          'La Organización Mundial de la Salud señala que la salud materno-infantil no depende únicamente de la atención sanitaria: está determinada por una combinación de determinantes estructurales y de factores intermedios que median las condiciones de vida.',
        ],
      },
      {
        heading: 'Factores estructurales',
        bullets: [
          'Pobreza y desigualdad de ingresos en la población.',
          'Acceso limitado y/o insuficiente a servicios de salud y medicamentos.',
          'Recursos y capacidad instalada insuficientes en los sistemas de salud.',
        ],
      },
      {
        heading: 'Factores intermedios',
        bullets: [
          'Nivel socioeconómico de la madre.',
          'Acceso a servicios de salud (proximidad, calidad y calidez de atención).',
          'Educación materna y nivel de conocimientos sobre salud sexual y reproductiva.',
          'Entorno rural o urbano.',
          'Equidad de género en el reconocimiento del cuidado.',
        ],
      },
      {
        paragraphs: [
          'Los determinantes sociales explican por qué las tasas de mortalidad materna e infantil se concentran en contextos de vulnerabilidad y por qué las intervenciones de salud pública deben acompañarse de políticas de equidad.',
        ],
      },
    ],
  },
  {
    id: 'prematuridad-bajo-peso',
    title: 'Prematuridad y bajo peso al nacer',
    shortTitle: 'Prematuridad y bajo peso',
    icon: 'premature',
    blocks: [
      {
        paragraphs: [
          'La prematurez se define clínicamente como el nacimiento antes de las 37 semanas de gestación (criterio de la Organización Mundial de la Salud) y el bajo peso al nacer como aquel peso inferior a 2 500 gramos al nacer.',
        ],
      },
      {
        heading: 'Factores de riesgo',
        bullets: [
          'Tabaquismo, consumo de alcohol y otras exposiciones periovítales.',
          'Hipertensión y diabetes gestacional.',
          'Bajo peso materno y bajo índice de masa corporal.',
          'Infecciones y condiciones que alteran el periodo prenatal.',
        ],
      },
      {
        heading: 'Complicaciones neonatales',
        paragraphs: [
          'La prematurez y el bajo peso son los principales determinantes de complicaciones neonatales: inestabilidad respiratoria, infecciones, asfixia perinatal, derrames y mayor riesgo de mortalidad neonatal e infantil.',
        ],
        callout:
          'Por ello la vigilancia del registro de nacimientos y la notificación de complicaciones neonatales son esenciales para la reducción de la mortalidad materna e infantil.',
      },
    ],
  },
  {
    id: 'nom-007',
    title: 'NOM-007-SSA2-2016 · Atención de la mujer durante el embarazo, parto y puerperio',
    shortTitle: 'NOM-007 y conceptos clave',
    icon: 'norm',
    blocks: [
      {
        heading: 'Definiciones básicas',
        paragraphs: [
          'La Norma Oficial Mexicana NOM-007-SSA2-2016 establece las definiciones para la atención de la mujer durante el embarazo, parto y puerperio, así como de la persona recién nacida: embarazo, parto, puerperio, muerte materna y nacido vivo.',
        ],
      },
      {
        heading: 'Esquema de controles prenatales',
        paragraphs: [
          'La norma contempla un esquema de controles prenatales mínimos de cinco consultas, con un objetivo de alcanzar ocho controles en el periodo ideal, iniciando el primer control en el primer trimestre de gestación.',
        ],
      },
      {
        heading: 'Atención integral y enfoque preventivo',
        paragraphs: [
          'La conformación del expediente clínico y la atención integral se sustentan en un enfoque preventivo: identificación temprana de factores de riesgo, tamizaje, educación prenatal y atención humanizada durante el puerperio y el recién nacido.',
        ],
        bullets: [
          'Atención del embarazo: control prenatal completo y oportuno.',
          'Atención del parto: manejo del trabajo de parto y parto humanizado.',
          'Atención del puerperio: vigilancia de complicaciones maternas.',
          'Atención del recién nacido: reconocimiento del nacido vivo y cuidados neonatales.',
        ],
      },
    ],
  },
]

/** Temas que pertenecen a cada pantalla informativa exclusiva. */
export const CAUSAS_TOPIC_IDS = ['causas-mortalidad-materna', 'determinantes-salud'] as const
export const NORMATIVA_TOPIC_IDS = ['nom-007', 'prematuridad-bajo-peso'] as const

export type InfoSectionId = 'causas' | 'normativa'

export function topicSection(topicId: string): InfoSectionId {
  return (NORMATIVA_TOPIC_IDS as readonly string[]).includes(topicId) ? 'normativa' : 'causas'
}

export function topicsForSection(section: InfoSectionId): KnowledgeTopic[] {
  const ids: readonly string[] = section === 'causas' ? CAUSAS_TOPIC_IDS : NORMATIVA_TOPIC_IDS
  return ids
    .map((id) => KNOWLEDGE_TOPICS.find((topic) => topic.id === id))
    .filter((topic): topic is KnowledgeTopic => Boolean(topic))
}

export interface CarouselFact {
  id: string
  kicker: string
  value: string
  unit: string
  note: string
  source: string
}

export const INEGI_FACTS: CarouselFact[] = [
  {
    id: 'mortalidad-materna',
    kicker: 'Dato INEGI · Razón de mortalidad materna',
    value: '38.2',
    unit: 'muertes por cada 100,000 nacidos vivos',
    note: 'Razón publicada por el INEGI/CNI para el año 2022; concentración en complicaciones obstétricas.',
    source: 'INEGI · CNI',
  },
  {
    id: 'nacimientos',
    kicker: 'Dato INEGI · Nacimientos registrados',
    value: '1,678,532',
    unit: 'nacidos vivos registrados en 2025',
    note: 'Total de nacimientos registrados por el Banco de Indicadores del INEGI en el último año.',
    source: 'INEGI · Banco de Indicadores',
  },
  {
    id: 'mortalidad-infantil',
    kicker: 'Dato INEGI · Mortalidad infantil',
    value: '13.3',
    unit: 'defunciones por cada 1,000 nacidos vivos',
    note: 'Tasa publicada por el CNI (2022); refuerza la vigilancia de la prematurez y el bajo peso.',
    source: 'INEGI · CNI',
  },
  {
    id: 'fecundidad',
    kicker: 'Dato INEGI · Fecundidad',
    value: '1.23',
    unit: 'hijos por mujer (TFR 2025)',
    note: 'Tasa global de fecundidad por mujeres de 15 a 49 años; tendencia asociada a metas de planificación familiar.',
    source: 'INEGI · Banco de Indicadores',
  },
]
