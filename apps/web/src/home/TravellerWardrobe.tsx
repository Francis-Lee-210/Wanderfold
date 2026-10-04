import { useEffect, useRef, useState } from 'react'
import { PaperSelect } from '../ui/PaperSelect'
import { OUTFITS, VIEWS, wardrobeFrame } from './wardrobe'
import './wardrobe.css'

/** Three drawn views, one outfit at a time; scroll never captures wheel or touch input. */
export function TravellerWardrobe({ reduced }: { reduced: boolean }) {
  const section = useRef<HTMLElement>(null)
  const [frame, setFrame] = useState({ outfit: 0, view: 0 })
  const [manual, setManual] = useState(false)
  const [systemReduced, setSystemReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const still = reduced || systemReduced
  useEffect(() => {
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const change = () => setSystemReduced(motion?.matches ?? false)
    motion?.addEventListener('change', change)
    return () => motion?.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    if (manual || still) return
    let request = 0
    const paint = () => {
      request = 0
      const rect = section.current?.getBoundingClientRect()
      if (!rect || rect.top > innerHeight || rect.bottom < 0) return
      const next = wardrobeFrame(-rect.top / Math.max(1, rect.height - innerHeight))
      setFrame(current => current.outfit === next.outfit && current.view === next.view ? current : next)
    }
    const schedule = () => { if (!request) request = requestAnimationFrame(paint) }
    paint()
    window.addEventListener('scroll', schedule, { passive: true }); window.addEventListener('resize', schedule)
    return () => { cancelAnimationFrame(request); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule) }
  }, [manual, still])
  const outfit = OUTFITS[frame.outfit]
  // Glowworm's painted figure is 673px tall versus ~870px in the other sheets.
  // Scale around its feet to match their height and shared ~940px floor.
  const figureTransform = outfit.id === 'glowworm' ? 'translate(256 940) scale(1.29) translate(-256 -865)' : undefined
  return <section ref={section} id="the-traveller" className={`traveller-wardrobe${still ? ' wardrobe-still' : ''}`} aria-labelledby="wardrobe-title">
    <div className="wardrobe-sticky">
      <header className="wardrobe-heading"><div><p className="eyebrow">MANY PLACES. ONE FAMILIAR FACE.</p><h2 id="wardrobe-title">Dressed for<br/><em>the next discovery.</em></h2></div><a href="#beyond-the-wardrobe">Continue the journey <span aria-hidden="true">↓</span></a></header>
      <div className="wardrobe-stage">
        <div className="wardrobe-place" key={outfit.scene} aria-hidden="true"><img src={`/journey/${outfit.scene}`} alt="" loading="lazy" decoding="async" /></div>
        <div className="wardrobe-caption"><span className="wardrobe-count">{String(frame.outfit + 1).padStart(2, '0')} / {OUTFITS.length}</span><p className="eyebrow">{outfit.place}</p><h3>{outfit.title}</h3><p>{outfit.detail}</p></div>
        <div className="wardrobe-figure" data-outfit={outfit.id} key={`${outfit.id}-${frame.view}`}>
          <svg viewBox="0 0 512 1024" role="img" aria-label={`${outfit.place} outfit, ${VIEWS[frame.view].toLowerCase()} view`}>
            <g transform={figureTransform}>
              <svg viewBox={`${frame.view * 512} 0 512 1024`} width="512" height="1024" overflow="hidden">
                <image href={`/journey/wardrobe/${outfit.id}-views-v1.webp`} width="1536" height="1024" />
              </svg>
            </g>
          </svg>
        </div>
        <span className="wardrobe-floor" aria-hidden="true" />
      </div>
      <div className="wardrobe-controls"><label><span>Explore a look</span><PaperSelect aria-label="Traveller outfit" value={String(frame.outfit)} onChange={event => { setManual(true); setFrame({ outfit: Number(event.target.value), view: 0 }) }}>{OUTFITS.map((look,index) => <option key={look.id} value={index}>{look.place}</option>)}</PaperSelect></label><div className="wardrobe-views" role="group" aria-label="Character view">{VIEWS.map((view,index) => <button type="button" key={view} aria-pressed={frame.view === index} onClick={() => { setManual(true); setFrame(current => ({ ...current, view: index })) }}>{view}</button>)}</div><div className="wardrobe-scroll-hint">{manual && !still ? <button onClick={() => setManual(false)}>Follow scrolling again <span aria-hidden="true">↓</span></button> : <span>{still ? 'Choose a look and turn the view.' : 'Scroll to turn. Keep going to change.'}</span>}</div><p className="wardrobe-inspiration">All inspired by New Zealand.</p></div>
    </div>
  </section>
}
