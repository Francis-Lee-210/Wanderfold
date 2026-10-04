import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { Account } from '../projects/api'
import { errorMessage } from '../projects/api'
import { SiteHeader } from '../ui/SiteHeader'
import { Brand } from '../ui/Brand'
import { TravellerWardrobe } from './TravellerWardrobe'
import './journey.css'

/** One passive scroll reader, no scroll hijacking and no React render per frame. */
function usePaperJourney(reduced: boolean) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const surface = root.current
    if (!surface) return
    const scenes = [...surface.querySelectorAll<HTMLElement>('[data-scroll-scene]')]
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    let frame = 0
    const paint = () => {
      frame = 0
      scenes.forEach(scene => {
        const bounds = scene.getBoundingClientRect()
        if (bounds.bottom < -innerHeight || bounds.top > innerHeight * 2) return
        const progress = reduced || motion?.matches ? 0 : Math.max(0, Math.min(1, -bounds.top / Math.max(1, bounds.height - innerHeight)))
        scene.style.setProperty('--progress', String(progress))
      })
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint) }
    paint()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    motion?.addEventListener('change', schedule)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); motion?.removeEventListener('change', schedule) }
  }, [reduced])
  return root
}

function Arrow() { return <span aria-hidden="true">↗</span> }

export function JourneyHome({ account, onSignOut, accessAvailable }: { account: Account; onSignOut: () => Promise<void>; accessAvailable: boolean }) {
  const [reduced, setReduced] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const root = usePaperJourney(reduced)
  return <div className={`journey-page${reduced ? ' journey-still' : ''}`} ref={root}>
    <div className="journey-header"><SiteHeader active="home" account={account} disabled={!accessAvailable} signingOut={signingOut} onSignOut={() => {
      if (signingOut) return
      setSigningOut(true); setError('')
      void onSignOut().catch(failure => setError(errorMessage(failure))).finally(() => setSigningOut(false))
    }} /></div>
    {error && <p className="account-error" role="alert">{error}</p>}
    <main id="journey-main">
      <section className="journey-opening" data-scroll-scene aria-labelledby="journey-title">
        <div className="journey-opening-sticky">
          <div className="journey-intro">
            <p className="eyebrow">A SMALL STAGE. A WORLD IN MOTION.</p>
            <h1 id="journey-title" data-page-focus tabIndex={-1}>A little wander.<br/><em>A world of your own.</em></h1>
            <p>A painted journey in your hands.<br className="journey-mobile-break"/> A blank page waiting on your desk.</p>
            <div className="journey-actions"><Link className="journey-ink-link" to="/projects">Open my stages <Arrow /></Link><a className="journey-text-link" href="#the-journey">Explore the journey <span aria-hidden="true">↓</span></a></div>
          </div>
          <div className="journey-landscape" role="img" aria-label="Layers of painted hills and a river winding through the mobile game's green valley.">
            <img className="journey-landscape-back" src="/journey/pasture.jpg" width="1680" height="945" alt="" fetchPriority="high" />
            <div className="journey-landscape-caption"><span>FROM THE MOBILE SKETCHBOOK</span><span>01 / The first step</span></div>
          </div>
          <div className="journey-scroll-note"><span>SCROLL TO TURN THE PAGE</span><span aria-hidden="true">↓</span></div>
        </div>
      </section>

      <section className="journey-note" id="the-journey" aria-labelledby="journey-note-title">
        <p className="eyebrow">ONE WORLD. TWO WAYS IN.</p>
        <h2 id="journey-note-title">Some stories are found.<br/><em>Some are made by you.</em></h2>
        <p>Follow a little traveller through painted places. Then step behind the scenery: shape a path, give it movement, and let someone else discover it.</p>
      </section>

      <section className="journey-scene journey-cavern" data-scroll-scene aria-labelledby="mobile-title">
        <div className="journey-scene-sticky">
          <div className="journey-scene-art" aria-hidden="true"><img src="/journey/cavern.jpg" width="1680" height="945" alt="" loading="lazy" decoding="async" /><div className="journey-cave-lights">{[11,19,28,41,57,69,82,91].map((left,index) => <i key={left} style={{ left: `${left}%`, height: `${12 + index % 3 * 8}%` }} />)}</div></div>
          <div className="journey-scene-copy"><p className="eyebrow">01 / PLAY ON MOBILE</p><h2 id="mobile-title">A small movement.<br/><em>A little magic.</em></h2><p>Tilt a bridge into place. Guide the light. Use a little sound to wake the way ahead. Explore painted caves, mountain paths and places worth pausing for.</p><Link className="journey-text-link" to="/learn#movement">Find your footing <Arrow /></Link><span className="journey-art-note">Glowworm Cavern · Original mobile artwork</span></div>
          <span className="journey-scene-number" aria-hidden="true">I</span>
        </div>
      </section>

      <section className="journey-workshop" aria-labelledby="workshop-title">
        <div className="journey-workshop-copy"><p className="eyebrow">02 / CREATE ON THE WEB</p><h2 id="workshop-title">Your next world<br/><em>starts with a line.</em></h2><p>Lay a path. Place a bridge. Choose a painted scene. Build at your own pace, with saved drafts, undo and named versions to keep your ideas close.</p><div className="journey-actions"><Link className="journey-ink-link" to="/projects">Make a stage <Arrow /></Link><Link className="journey-text-link" to="/learn">Open the field guide <Arrow /></Link></div></div>
        <div className="journey-sketch" aria-label="An illustration of a stage being designed in the workshop" role="img">
          <div className="journey-sketch-bar"><span>THE WANDERFOLD WORKSHOP</span><span aria-hidden="true">+ &nbsp; − &nbsp; ↶</span></div>
          <div className="journey-sketch-canvas"><img src="/journey/village.jpg" alt="" width="1200" height="800" loading="lazy" decoding="async" /><div className="journey-sketch-grid" /><svg viewBox="0 0 520 270" aria-hidden="true"><path d="M0 217h118v-35h111v-30h90v-42h119v-29h82"/><path className="sketch-draft" d="M120 181h109v-29h88"/><circle cx="229" cy="181" r="5"/><circle cx="317" cy="151" r="5"/></svg><svg className="journey-sketch-traveller" viewBox="73 28 168 291" aria-hidden="true"><image href="/journey/glowworm-hero-atlas-v1.png" width="1254" height="1254" /></svg></div>
          <div className="journey-sketch-footer"><span>A path. A bridge. A possibility.</span><span aria-hidden="true">↗</span></div>
        </div>
      </section>

      <section className="journey-scene journey-summit" data-scroll-scene aria-labelledby="playtest-title">
        <div className="journey-scene-sticky"><div className="journey-scene-art" aria-hidden="true"><img src="/journey/summit.jpg" width="1680" height="1120" alt="" loading="lazy" decoding="async" /></div>
          <div className="journey-scene-copy"><p className="eyebrow">03 / FROM DESK TO POCKET</p><h2 id="playtest-title">Made on a page.<br/><em>Felt in your hands.</em></h2><p>Play your stage in the browser. Save it, then open a fixed version on your phone with a QR code or PIN. See how it feels. Come back and make it yours.</p><Link className="journey-text-link" to="/projects">Take a stage for a walk <Arrow /></Link><span className="journey-art-note">Alpine Ascent · Original mobile artwork</span></div>
          <span className="journey-scene-number" aria-hidden="true">III</span>
        </div>
      </section>

      <TravellerWardrobe reduced={reduced} />

      <section id="beyond-the-wardrobe" className="journey-community" aria-labelledby="community-title">
        <figure><img src="/journey/forest.jpg" width="1200" height="686" alt="Sunlit forest canopy from the mobile journey, painted in layered greens and gold." loading="lazy" decoding="async" /><figcaption>A world grows when someone else steps inside.</figcaption></figure>
        <div><p className="eyebrow">04 / LEAVE A PATH FOR SOMEONE</p><h2 id="community-title">Your story.<br/><em>Someone’s next adventure.</em></h2><p>Share a stage for review. Discover approved worlds, exchange ideas in the forum, and leave thoughtful feedback for their makers.</p><Link className="journey-ink-link" to="/community">Step into the community <Arrow /></Link><div className="journey-community-links"><Link to="/community/forum">Game forum <Arrow /></Link><Link to="/community/rankings">Map rankings <Arrow /></Link><Link to="/community/authoring">Author’s desk <Arrow /></Link></div></div>
      </section>
      <section className="journey-ending"><img src="/traveller-logo-v1.webp" width="54" height="61" alt="" /><p className="eyebrow">THE NEXT PAGE IS YOURS.</p><h2>Wander further.</h2><Link className="journey-ink-link" to="/projects">Back to my stages <Arrow /></Link></section>
    </main>
    <footer className="journey-footer"><Link to="/" aria-label="Wanderfold home"><Brand compact /></Link><p>Unfold your world.</p><button type="button" aria-pressed={reduced} onClick={() => setReduced(value => !value)}>{reduced ? 'Motion off' : 'Reduce motion'}</button><Link to="/learn">Field guide <Arrow /></Link></footer>
  </div>
}
