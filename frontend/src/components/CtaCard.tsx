interface Props {
  onCalculate: () => void
}

export default function CtaCard({ onCalculate }: Props) {
  return (
    <div className="cta-card">
      <p className="eyebrow light">Siguiente paso</p>
      <h3 className="cta-title">Calcula la tasa con tus datos</h3>
      <p className="cta-text">
        Usa los conteos reales del INEGI o captura tus propios valores para comparar la razón de
        mortalidad materna, neonatal o infantil frente a la referencia oficial.
      </p>
      <button type="button" className="cta-arrow" onClick={onCalculate} aria-label="Ir a la calculadora de tasas">
        <svg className="cta-arrow-svg" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 17 17 7M9 7h8v8"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <p className="cta-hint">Ir a la Calculadora de Tasas</p>
    </div>
  )
}
