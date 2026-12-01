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

export interface IndicatorContent {
  rateId: string
  populationLabel: string
  definition: string
  causes: string[]
  socialFactors: string[]
}

export const INDICATOR_CONTENT: IndicatorContent[] = [
  {
    rateId: 'mortalidad_infantil',
    populationLabel: 'Menores de 1 año',
    definition:
      'Defunciones de niñas y niños menores de un año por cada 1 000 nacidos vivos registrados en el año de referencia.',
    causes: [
      'Prematuridad y bajo peso al nacer.',
      'Asfixia perinatal y complicaciones del parto.',
      'Infecciones neonatales y del tracto respiratorio o intestinal.',
      'Retrasos en la atención del recién nacido en contextos de riesgo.',
    ],
    socialFactors: [
      'Acceso a atención obstétrica y neonatal oportuna.',
      'Control prenatal temprano y completo.',
      'Nivel socioeconómico y ruralidad.',
      'Recursos de salud neonatal en el primer nivel de atención.',
    ],
  },
  {
    rateId: 'mortalidad_materna',
    populationLabel: 'Mujeres en embarazo, parto y puerperio',
    definition:
      'Defunciones de mujeres por complicaciones del embarazo, parto o puerperio, por cada 100 000 nacidos vivos.',
    causes: [
      'Hemorragia obstétrica (principal causa de muerte materna).',
      'Hipertensión arterial del embarazo: preeclampsia y eclampsia.',
      'Complicaciones del puerperio (sepsis, hemorragia postparto).',
      'Aborto como causa obstétrica y ginecológica.',
    ],
    socialFactors: [
      'Acceso a atención obstétrica calificada.',
      'Control prenatal y preparación para el parto.',
      'Nivel socioeconómico y educación materna.',
      'Ruralidad y distancia a servicios de salud.',
    ],
  },
  {
    rateId: 'natalidad',
    populationLabel: 'Población general',
    definition: 'Nacimientos registrados por cada 1 000 habitantes de la población.',
    causes: [
      'Fecundidad de la población.',
      'Uso de anticonceptivos y planificación familiar.',
      'Edad de la madre y condiciones reproductivas.',
    ],
    socialFactors: [
      'Acceso a servicios de planificación familiar.',
      'Nivel socioeconómico y educación.',
      'Ruralidad y acceso a atención ginecológica.',
    ],
  },
  {
    rateId: 'fecundidad_global',
    populationLabel: 'Mujeres de 15 a 49 años',
    definition:
      'Número promedio de hijas e hijos que tendría una mujer durante su vida reproductiva (15 a 49 años).',
    causes: [
      'Fecundidad por grupos de edad.',
      'Fertilidad temprana y uso de anticonceptivos.',
    ],
    socialFactors: [
      'Educación y acceso a planificación familiar.',
      'Nivel socioeconómico.',
      'Equidad de género y salud sexual y reproductiva.',
    ],
  },
  {
    rateId: 'mortalidad_neonatal',
    populationLabel: 'Recién nacidos (0 a 28 días)',
    definition:
      'Muertes de recién nacidos durante los primeros 0 a 28 días de vida por cada 1 000 nacidos vivos.',
    causes: [
      'Complicaciones de la prematurez.',
      'Asfixia perinatal.',
      'Infecciones neonatales.',
      'Dificultades respiratorias del recién nacido.',
    ],
    socialFactors: [
      'Atención obstétrica de urgencia.',
      'Control prenatal.',
      'Recursos de salud neonatal (atención neonatal).',
    ],
  },
  {
    rateId: 'mortalidad_niñez',
    populationLabel: 'Menores de 5 años',
    definition: 'Muertes de personas menores de 5 años por cada 1 000 nacidos vivos.',
    causes: [
      'Complicaciones perinatales y prematuridad.',
      'Desnutrición y enfermedades infecciosas en menores de 5 años.',
      'Condiciones no transmisibles y accidentes.',
    ],
    socialFactors: [
      'Acceso a atención primaria.',
      'Nivel socioeconómico y nutrición.',
      'Ruralidad.',
    ],
  },
]

export const KNOWLEDGE_TOPICS: KnowledgeTopic[] = [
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
]

export const NORMATIVA_TOPIC_IDS = ['nom-007', 'prematuridad-bajo-peso'] as const

export type InfoSectionId = 'causas' | 'normativa'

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
