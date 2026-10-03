import './brand.css'

/** One visual identity; the folded-book image is decorative beside its name. */
export function Brand({ compact = false }: { compact?: boolean }) {
  return <span className={`brand${compact ? ' brand--compact' : ''}`}>
    <img className="brand-mark" src="/wanderfold.svg" width={32} height={32} alt="" aria-hidden="true" />
    <span className="brand-copy"><span className="brand-name">Wanderfold</span><small className="brand-subtitle">Workshop</small></span>
  </span>
}
