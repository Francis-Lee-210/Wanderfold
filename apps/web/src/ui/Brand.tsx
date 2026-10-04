import './brand.css'

/** The mobile traveller's folded hood, drawn as a quiet ink silhouette. */
export function Brand({ compact = false }: { compact?: boolean }) {
  return <span className={`brand${compact ? ' brand--compact' : ''}`}>
    <span className="brand-emblem" aria-hidden="true"><img className="brand-mark" src="/traveller-logo-v1.webp" width={40} height={40} alt="" /><i className="brand-light brand-light-one" /><i className="brand-light brand-light-two" /></span>
    <span className="brand-copy"><span className="brand-name">Wanderfold</span><small className="brand-subtitle">Unfold your world</small></span>
  </span>
}
