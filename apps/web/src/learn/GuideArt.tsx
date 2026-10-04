import { useId } from 'react'
import type { GuideTopic } from './topics'

/** Neutral diagrams explain the action without loading a retired theme atlas. */
function Traveller({ x, y }: { x: number; y: number }) {
  return <g transform={'translate(' + x + ' ' + y + ')'} fill="#5c8b7a" stroke="#223c42" strokeWidth="2"><circle cx="12" cy="7" r="6" /><path d="M6 16H18L23 35H1Z" /></g>
}
function Surface({ x, y, width = 32 }: { x: number; y: number; width?: number }) {
  return <rect x={x} y={y} width={width} height="12" rx="2" fill="#526864" stroke="#223c42" strokeWidth="2" />
}
function Exit({ x, y }: { x: number; y: number }) {
  return <g transform={'translate(' + x + ' ' + y + ')'}><path d="M0 40V0H24V40" fill="none" stroke="#5c8b7a" strokeWidth="4" /><path d="M8 18H30M24 12L30 18L24 24" fill="none" stroke="#b28a35" strokeWidth="3" /></g>
}
function MechanismSymbol({ kind }: { kind: GuideTopic['illustration'] }) {
  if (kind === 'flameVent') return <g><rect x="188" y="142" width="48" height="18" rx="3" fill="#526864" /><path d="M198 140Q184 120 206 94Q200 112 216 114Q224 90 228 74Q252 116 228 140Z" fill="#e77c2f" /><path d="M208 138Q204 125 217 114Q227 128 223 138Z" fill="#f3c366" /></g>
  if (kind.startsWith('spike')) {
    const angle = kind === 'spikeRight' ? 90 : kind === 'spikeDown' ? 180 : kind === 'spikeLeft' ? 270 : 0
    return <g transform={'translate(212 122) rotate(' + angle + ')'}><path d="M-20 22L0-24L20 22Z" fill="#526864" stroke="#223c42" strokeWidth="2" /><path d="M-24 24H24" stroke="#223c42" strokeWidth="5" /></g>
  }
  if (kind === 'slideZone') return <g><rect x="132" y="96" width="160" height="64" fill="#5c8b7a16" stroke="#5c8b7a" strokeDasharray="5 4" /><path d="M184 154Q195 130 212 148L236 154Z" fill="#5c8b7a" /><path d="M154 114H270M162 106L154 114L162 122M262 106L270 114L262 122" fill="none" stroke="#5c8b7a" strokeWidth="3" /><text x="150" y="84">neutral → tilt → slide</text></g>
  if (kind === 'fallZone') return <g><rect x="160" y="64" width="96" height="96" fill="#e77c2f12" stroke="#e77c2f" strokeDasharray="5 4" /><path d="M208 76V140M198 130L208 140L218 130" fill="none" stroke="#e77c2f" strokeWidth="3" /><text x="150" y="50">authored fatal drop</text></g>
  if (kind === 'windField') return <g fill="none" stroke="#5c8b7a" strokeWidth="3"><rect x="160" y="64" width="96" height="96" strokeDasharray="5 4" /><path d="M172 96H244M236 90L244 96L236 102M172 128H244M236 122L244 128L236 134" /></g>
  return <g><circle cx="212" cy="128" r="24" fill="#dae5d8" stroke="#526864" strokeWidth="3" /><path d="M200 128H224M212 116V140" stroke="#5c8b7a" strokeWidth="3" /><circle cx="212" cy="128" r="5" fill="#b28a35" /></g>
}
export function GuideArt({ topic }: { topic: GuideTopic }) {
  const grid = useId(); const title = useId(); const description = useId()
  const kind = topic.illustration
  const avalanche = kind === 'avalanche'
  const crossing = kind === 'foldingBridge' || kind === 'prismBridge' || kind === 'compassBridge'
  const vehicle = kind === 'ferryPlatform' || kind === 'railPlatform' || kind === 'tiltElevator'
  const caption = avalanche ? 'Wait outside the fall path. Watch the source warning, then cross during the clear interval between snowballs.' : kind === 'movement' ? 'Jump path on the logical tile grid. Each square is 32 logical pixels.' : crossing ? 'Landing shores → align and hold → locked deck. Keep activation ground and the bridge footprint clear.' : vehicle ? 'Safe landing → board or activate → follow the clear authored track.' : 'Neutral action diagram. Scene artwork does not define collision.'
  return <figure className={avalanche ? 'guide-art guide-art-avalanche' : 'guide-art'}><svg viewBox="0 0 384 192" role="img" aria-labelledby={title} aria-describedby={avalanche ? description : undefined}>
    <title id={title}>{topic.title} diagram on a 32 pixel tile grid</title>
    {avalanche && <desc id={description}>A traveller waits on safe ground to the left, outside the marked fall path. A source warning precedes a snowball falling toward the landing area. Cross during the clear interval.</desc>}
    <defs><pattern id={grid} width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#223c4220" /></pattern></defs>
    <rect width="384" height="192" fill="#f0e6d2" /><rect width="384" height="192" fill={'url(#' + grid + ')'} />
    {Array.from({ length: 12 }, (_, i) => (!crossing && !vehicle && !avalanche || i < 3 || i > 8) && <Surface key={i} x={i * 32} y={160} />)}
    <Traveller x={40} y={120} />
    {avalanche ? <><path d="M28 158H108" stroke="#5c8b7a" strokeWidth="5" strokeLinecap="round" /><text x="32" y="104">Wait here</text><text x="232" y="24" textAnchor="middle">Source warning</text><path d="M204 45L198 39M232 39V32M260 45L266 39" stroke="#526864" strokeWidth="2" strokeLinecap="round" /><circle cx="232" cy="70" r="19" fill="#fff9ed" stroke="#526864" strokeWidth="2" /><path d="M220 73Q224 61 237 61M237 79Q241 77 244 72" fill="none" stroke="#526864" strokeWidth="1.5" strokeLinecap="round" /><path d="M208 92V150M256 92V150" fill="none" stroke="#223c4266" strokeWidth="2" strokeDasharray="4 4" /><path d="M232 96V135M225 128L232 135L239 128" fill="none" stroke="#223c42" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><text x="270" y="112">Fall path</text><ellipse cx="232" cy="156" rx="27" ry="4" fill="none" stroke="#526864" strokeWidth="2" /><text x="270" y="150">Landing area</text></> : kind === 'movement' ? <><Traveller x={152} y={42} /><path d="M76 140Q144 0 232 140" stroke="#5c8b7a" strokeWidth="2" strokeDasharray="5 5" fill="none" /><text x="244" y="80">hold / release</text><Surface x={240} y={128} width={96} /></> : crossing ? <>
      <rect x="32" y="96" width="64" height="64" fill="#eab85f22" stroke="#b28a35" strokeDasharray="4 3" />
      <Surface x={96} y={148} width={192} />
      {kind === 'compassBridge' ? <><circle cx="192" cy="84" r="44" fill="#dae5d8" stroke="#526864" strokeWidth="4" /><path d="M192 50V84L180 96" fill="none" stroke="#b28a35" strokeWidth="4" /><circle cx="192" cy="84" r="5" fill="#223c42" /><text x="188" y="28">N</text><text x="246" y="88">E</text><text x="188" y="144">S</text><text x="124" y="88">W</text></> : kind === 'prismBridge' ? <><path d="M124 82L144 104L124 126L104 104Z" fill="#dae5d8" stroke="#526864" strokeWidth="2" /><path d="M124 104L262 80L275 145" fill="none" stroke="#b28a35" strokeWidth="3" /></> : <><path d="M96 148V52H288" fill="none" stroke="#223c4240" strokeDasharray="5 4" /><path d="M96 148L200 58" stroke="#5c8b7a" strokeWidth="8" opacity=".35" /><text x="240" y="76">tilt → hold</text></>}
      <text x="104" y="182">locked landing span</text>
    </> : vehicle ? <><path d={kind === 'tiltElevator' ? 'M196 40V148' : 'M104 148H280'} fill="none" stroke="#223c4266" strokeDasharray="5 4" /><Surface x={144} y={128} width={96} /><rect x="144" y="64" width="96" height="64" fill="#eab85f22" stroke="#b28a35" strokeDasharray="4 3" /><text x="110" y="38">clear track + boarding area</text></> : kind === 'terrain' ? <><Surface x={128} y={112} width={96} /><path d="M248 160L264 128L280 160Z" fill="#526864" /><Exit x={308} y={112} /></> : kind === 'checkpoint' ? <><path d="M176 160V108L194 116L176 124" fill="#dae5d8" stroke="#5c8b7a" strokeWidth="3" /><Exit x={296} y={112} /><text x="126" y="52">return point during a run</text></> : kind === 'first-level' || kind === 'goal' ? <><Surface x={144} y={128} width={96} /><Exit x={300} y={112} /><text x="132" y="70">start → route → exit</text></> : <>
      <rect x="32" y="96" width="96" height="64" fill="#eab85f22" stroke="#b28a35" strokeDasharray="4 3" />
      <MechanismSymbol kind={kind} /><text x="32" y="84">Marked shore</text>
    </>}
  </svg><figcaption>{caption} Schematic: use Inspector values for the authored footprint.</figcaption></figure>
}
