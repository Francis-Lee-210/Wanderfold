import { useId } from 'react'
import { paperPack } from '../art/paper-pack.generated'
import type { GuideTopic } from './topics'

/** The guide uses the actual shared sprite commands, without copied/new assets.
 * Safe shore -> action -> visible response follows the mechanism design preview;
 * only current folding/prism/compass/transport rules are used, never its fire or
 * permanent-stability-bridge proposals. These are annotated schematics.
 */
function Sprite({ name, x, y, width, height }: { name: string; x: number; y: number; width?: number; height?: number }) {
  const sprite = paperPack.sprites[name]
  if (!sprite) return null
  return <g transform={`translate(${x} ${y}) scale(${(width ?? sprite.width) / sprite.width} ${(height ?? sprite.height) / sprite.height})`}>
    {sprite.commands.map(({ kind, color, p }, index) => kind === 'rect' ? <rect key={index} x={p[0]} y={p[1]} width={p[2]} height={p[3]} fill={color} /> : kind === 'ellipse' ? <ellipse key={index} cx={p[0]} cy={p[1]} rx={p[2]} ry={p[3]} fill={color} /> : kind === 'line' ? <line key={index} x1={p[1]} y1={p[2]} x2={p[3]} y2={p[4]} stroke={color} strokeWidth={p[0]} /> : <polygon key={index} points={Array.from({ length: p.length / 2 }, (_, i) => `${p[i * 2]},${p[i * 2 + 1]}`).join(' ')} fill={color} />)}
  </g>
}
export function GuideArt({ topic }: { topic: GuideTopic }) {
  const grid = useId(); const title = useId(); const description = useId()
  const kind = topic.illustration
  const avalanche = kind === 'avalanche'
  const crossing = kind === 'foldingBridge' || kind === 'prismBridge' || kind === 'compassBridge'
  const vehicle = kind === 'ferryPlatform' || kind === 'railPlatform' || kind === 'tiltElevator' || kind === 'pressureLift'
  const caption = avalanche ? 'Wait outside the fall path. Watch the source warning, then cross during the clear interval between snowballs.' : kind === 'movement' ? 'The same traveller as the game. Each grid square is 32 logical pixels.' : crossing ? 'Landing shores → align and hold → locked deck. Keep activation ground and the bridge footprint clear.' : vehicle ? 'Safe landing → board or activate → follow the clear authored track.' : 'Shared Paper Theatre artwork on the logical tile grid. Artwork does not define collision.'
  return <figure className={avalanche ? 'guide-art guide-art-avalanche' : 'guide-art'}><svg viewBox="0 0 384 192" role="img" aria-labelledby={title} aria-describedby={avalanche ? description : undefined}>
    <title id={title}>{topic.title} illustration on a 32 pixel tile grid</title>
    {avalanche && <desc id={description}>A traveller waits on green-marked ground to the left, outside the vertical fall path. A source warning precedes one round snowball falling toward the marked landing area. Cross during the clear interval between snowballs.</desc>}
    <defs><pattern id={grid} width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#223c4220" /></pattern></defs>
    <rect width="384" height="192" fill="#f0e6d2" /><rect width="384" height="192" fill={`url(#${grid})`} />
    {Array.from({ length: 12 }, (_, i) => (!crossing && !vehicle || i < 3 || i > 8) && <Sprite key={i} name="solid-0" x={i * 32} y={160} />)}
    <Sprite name="traveller-idle-0" x={40} y={120} width={40} height={40} />
    {avalanche ? <>
      <path d="M28 158H108" stroke="#5c8b7a" strokeWidth="5" strokeLinecap="round" />
      <text x="32" y="104">Wait here</text>
      <text x="232" y="24" textAnchor="middle">Source warning</text>
      <path d="M204 45L198 39M232 39V32M260 45L266 39" stroke="#526864" strokeWidth="2" strokeLinecap="round" />
      <circle cx="232" cy="70" r="19" fill="#fff9ed" stroke="#526864" strokeWidth="2" />
      <path d="M220 73Q224 61 237 61M237 79Q241 77 244 72" fill="none" stroke="#526864" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M208 92V150M256 92V150" fill="none" stroke="#223c4266" strokeWidth="2" strokeDasharray="4 4" />
      <path d="M232 96V135M225 128L232 135L239 128" fill="none" stroke="#223c42" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="270" y="112">Fall path</text>
      <ellipse cx="232" cy="156" rx="27" ry="4" fill="none" stroke="#526864" strokeWidth="2" />
      <path d="M260 156L266 150" fill="none" stroke="#526864" strokeWidth="1.5" />
      <text x="270" y="150">Landing area</text>
    </> : kind === 'movement' ? <><Sprite name="traveller-jump-0" x={152} y={42} width={40} height={40} /><path d="M76 140Q144 0 232 140" stroke="#5c8b7a" strokeWidth="2" strokeDasharray="5 5" fill="none" /><text x="244" y="80">hold / release</text><Sprite name="platform-3" x={240} y={128} width={96} height={32} /></> : crossing ? <>
      <rect x="32" y="96" width="64" height="64" fill="#eab85f22" stroke="#b28a35" strokeDasharray="4 3" />
      <Sprite name="platform-3" x={96} y={148} width={192} height={16} />
      {kind === 'compassBridge' ? <><Sprite name="compass-bridge-ring" x={144} y={36} width={96} height={96} /><Sprite name="compass-bridge-hub" x={176} y={68} /><text x="184" y="28">N</text><text x="246" y="88">E</text><text x="184" y="144">S</text><text x="124" y="88">W</text></> : kind === 'prismBridge' ? <><Sprite name="sign-prismWheel" x={110} y={78} width={42} height={42} /><path d="M136 100L262 80L275 145" fill="none" stroke="#eab85f" strokeWidth="3" /></> : <><path d="M96 148V52H288" fill="none" stroke="#223c4240" strokeDasharray="5 4" /><path d="M96 148L200 58" stroke="#5c8b7a" strokeWidth="8" opacity=".35" /><text x="240" y="76">tilt → hold</text></>}
      <text x="104" y="182">locked landing span</text>
    </> : vehicle ? <><path d={kind === 'tiltElevator' || kind === 'pressureLift' ? 'M196 40V148' : 'M104 148H280'} fill="none" stroke="#223c4266" strokeDasharray="5 4" /><Sprite name="platform-3" x={144} y={128} width={96} height={32} /><rect x="144" y="64" width="96" height="64" fill="#eab85f22" stroke="#b28a35" strokeDasharray="4 3" /><text x="110" y="38">clear track + boarding area</text></> : kind === 'terrain' ? <><Sprite name="platform-3" x={128} y={112} width={96} height={32} /><Sprite name="spike" x={248} y={128} /><Sprite name="goal" x={308} y={96} /></> : kind === 'checkpoint' ? <><Sprite name="checkpoint-unlit" x={160} y={128} /><Sprite name="goal" x={296} y={96} /><text x="126" y="52">return point during a run</text></> : kind === 'first-level' || kind === 'goal' ? <><Sprite name="platform-3" x={144} y={128} width={96} height={32} /><Sprite name="goal" x={300} y={96} /><text x="132" y="70">start → route → exit</text></> : <>
      <rect x="32" y="96" width="96" height="64" fill="#eab85f22" stroke="#b28a35" strokeDasharray="4 3" />
      <Sprite name="badge" x={192} y={112} width={48} height={48} /><Sprite name={`sign-${kind}`} x={198} y={118} width={36} height={36} />
      <text x="32" y="84">Marked shore</text><text x="188" y="84">{kind === 'activation' ? 'sensor' : 'component'}</text>
    </>}
  </svg><figcaption>{caption} Schematic: use Inspector values for the authored footprint.</figcaption></figure>
}
