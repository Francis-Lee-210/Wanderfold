import { isThemedMechanismKind } from '../../art/themed-mechanisms'
import type { ComponentKind, DecorationKind, TerrainKind, LevelDocumentV2 } from '@journalocracy/contracts'
import type { ReactNode } from 'react'

export type MaterialIconId = `component:${ComponentKind}` | `terrain:${TerrainKind}` | `decoration:${DecorationKind}`
export interface MaterialIconProps { id: MaterialIconId; className?: string; theme?: Pick<LevelDocumentV2, 'assetPackId' | 'themeId'> }

const C = { ink: '#223c42', surface: '#f0e6d2', teal: '#5c8b7a', mist: '#b9cdcb', coral: '#aa5250', amber: '#eab85f' }

// Open corners mean a reach, not a solid tile. Shape carries the distinction
// even without colour; small icons deliberately omit text and input badges.
function Reach({ danger = false }: { danger?: boolean }) {
  return <path d="M11 5H5V11M29 5H35V11M5 29V35H11M35 29V35H29" stroke={danger ? C.coral : C.teal} strokeWidth="1.8" />
}

function FlowReach({ color, danger = false }: { color: string; danger?: boolean }) {
  return <>
    <rect x="5" y="5" width="30" height="30" stroke={color} strokeWidth=".8" opacity=".4" />
    <path d="M11 5H5V11M29 5H35V11M5 29V35H11M35 29V35H29" stroke={color} strokeWidth="1.5" />
    {danger ? <>
      <path d="M14 10Q12 18 14 24M24 13Q26 21 24 29" stroke={color} strokeWidth=".9" />
      <circle cx="20" cy="15" r=".8" fill={color} /><circle cx="19" cy="25" r="1.2" fill={color} /><circle cx="29" cy="22" r=".8" fill={color} /><circle cx="13" cy="30" r=".7" fill={color} />
    </> : <>
      <path d="M9 15Q19 8 31 15Q19 11 9 17Z" fill={color} stroke="none" />
      <path d="M31 25Q21 18 9 25Q21 21 31 27Z" fill={color} stroke="none" />
    </>}
  </>
}

function Spikes({ turn }: { turn: number }) {
  return <g transform={`rotate(${turn} 20 20)`}>
    <path d="M4 28H36V35H4Z" fill={C.surface} />
    <path d="M4 28L10 12L16 28L23 8L30 28L35 16L36 28Z" fill={C.coral} />
    <path d="M10 20L12 27M23 17L26 27" stroke={C.surface} strokeWidth="1.8" />
  </g>
}

function Firefly({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M0 0L-9 -6L-6 4ZM0 0L9 -6L6 4Z" fill={C.surface} />
    <path d="M-9 -6L0 0L-6 4M9 -6L0 0L6 4" stroke={C.teal} strokeWidth="1.3" />
    <path d="M0 -4L3 0L0 8L-3 0Z" fill={C.amber} />
    <path d="M-2 -5L-4 -8M2 -5L4 -8" strokeWidth="1.4" />
    <circle cx="0" cy="-3" r="2" fill={C.teal} />
  </g>
}

/** Original 32px palette drawings. These are symbols, not runtime hitboxes. */
const glyphs: Partial<Record<MaterialIconId, ReactNode>> = {
  'component:playerSpawn': <>
    <path d="M8 12L21 4L31 11L20 15Z" fill={C.surface} />
    <path d="M20 15L21 4L31 11Z" fill={C.teal} stroke="none" />
    <path d="M16 17L24 17L29 31L20 28L10 32Z" fill={C.teal} />
    <path d="M20 18L20 28L26 30" fill={C.surface} />
    <path d="M15 31V35M24 31L27 35" />
  </>,
  'component:goal': <>
    <path d="M7 35V18Q8 8 20 4Q32 8 33 18V35" fill={C.teal} />
    <path d="M13 35V19Q13 13 20 10Q27 13 27 19V35" fill={C.surface} />
    <path d="M20 16L24 24L20 30L16 24Z" fill={C.amber} stroke={C.amber} />
    <path d="M5 35H35" />
  </>,
  'component:checkpoint': <>
    <path d="M15 10V8A5 5 0 0 1 25 8V10M8 35H32" />
    <path d="M9 14L20 9L31 14L27 31H13Z" fill={C.surface} />
    <path d="M9 14H31M13 31H27" stroke={C.teal} strokeWidth="3" />
    <path d="M20 17L24 23L20 28L16 23Z" fill={C.amber} stroke={C.amber} />
  </>,
  'component:spikeUp': <Spikes turn={0} />,
  'component:spikeDown': <Spikes turn={180} />,
  'component:spikeLeft': <Spikes turn={-90} />,
  'component:spikeRight': <Spikes turn={90} />,
  'component:gate': <>
    <path d="M5 35V5H35V35" />
    <path d="M9 9H31V34H9Z" fill={C.surface} />
    <path d="M9 9L16 13V34L9 30ZM24 9L31 13V34L24 30Z" fill={C.teal} />
    <path d="M16 13L24 9V30L16 34Z" fill={C.mist} />
  </>,
  'component:railPlatform': <>
    <path d="M4 30H36M5 25V35M35 25V35" stroke={C.teal} />
    <path d="M10 17H30L27 24H13Z" fill={C.surface} />
    <path d="M10 17H30" stroke={C.teal} strokeWidth="3" />
    <circle cx="15" cy="27" r="2.5" fill={C.surface} /><circle cx="25" cy="27" r="2.5" fill={C.surface} />
    <path d="M15 8H25M15 8L18 5M15 8L18 11M25 8L22 5M25 8L22 11" />
  </>,
  'component:ferryPlatform': <>
    <path d="M4 20H36L31 29H9Z" fill={C.surface} />
    <path d="M5 20H35M10 21L12 26M19 21V27M28 21L26 26" stroke={C.teal} strokeWidth="1.4" />
    <path d="M3 17V25H7M37 17V25H33" stroke={C.mist} strokeWidth="2.5" />
    <circle cx="20" cy="24" r="2" fill={C.amber} stroke="none" />
  </>,
  'component:tiltElevator': <>
    <path d="M8 5V35M32 5V35M5 5H11M29 5H35M5 35H11M29 35H35" stroke={C.teal} />
    <path d="M11 23H29V30H11Z" fill={C.surface} />
    <path d="M11 23H29" stroke={C.teal} strokeWidth="3" />
    <path d="M20 18V7M15 12L20 7L25 12" />
  </>,
  'component:windField': <>
    <Reach /><path d="M9 11H24L31 16H16Z" fill={C.mist} />
    <path d="M10 24H31L26 19M31 24L26 29M10 31H20" stroke={C.teal} />
  </>,
  'component:stabilityBridge': <>
    <path d="M3 23H9V36H3ZM31 23H37V36H31Z" fill={C.surface} />
    <path d="M7 19H15V23H7ZM26 19H34V23H26Z" fill={C.amber} />
    <path d="M18 19H23V23H18Z" stroke={C.amber} strokeDasharray="2 3" />
    <path d="M17 30L24 32L23 36L16 34Z" fill={C.amber} />
    <path d="M18 25V27M23 26V28" stroke={C.amber} strokeWidth="1.5" />
    <path d="M16 4H24L23 7L20 10L23 13L24 16H16L17 13L20 10L17 7Z" fill={C.surface} stroke={C.teal} strokeWidth="1.5" />
    <path d="M17 14H23" stroke={C.amber} />
  </>,
  'component:resonanceSwitch': <>
    <path d="M13 11L26 8L31 23L24 32L10 29L7 20Z" fill={C.surface} />
    <path d="M20 15L25 21L19 27L14 21Z" fill={C.teal} />
    <path d="M4 12Q0 20 4 28M35 12Q39 20 35 28" stroke={C.teal} />
  </>,
  'component:prismBridge': <>
    <path d="M3 29H11V37H3ZM29 29H37V37H29Z" fill={C.surface} />
    <path d="M11 29H29V32H11Z" fill={C.mist} stroke={C.teal} />
    <path d="M7 20V29M33 20V29" stroke={C.teal} strokeWidth="2.5" />
    <path d="M7 5L12 12L7 20L2 12Z" fill={C.mist} />
    <path d="M7 5V20L12 12Z" fill={C.teal} />
    <path d="M13 12H27" stroke={C.amber} strokeWidth="2.5" />
    <circle cx="33" cy="12" r="6" fill={C.surface} />
    <circle cx="33" cy="12" r="2" fill={C.amber} stroke={C.amber} />
  </>,
  'component:compassBridge': <>
    <circle cx="20" cy="20" r="14" fill={C.surface} />
    <path d="M6 20H10M30 20H34M20 6V10M20 30V34" />
    <path d="M17 7H23V33H17Z" fill={C.mist} />
    <path d="M17 13L20 7L23 13" fill={C.teal} stroke={C.teal} />
    <circle cx="20" cy="20" r="3" fill={C.amber} />
  </>,
  'component:rhythmLock': <>
    <path d="M12 18V12A8 8 0 0 1 28 12V18" />
    <rect x="8" y="18" width="24" height="17" rx="3" fill={C.surface} />
    <path d="M14 25V30M20 22V30M26 27V30" stroke={C.teal} strokeWidth="3" />
  </>,
  'component:foldingBridge': <>
    <path d="M7 30L18 18L22 22L11 34Z" fill={C.teal} />
    <path d="M18 18H35V23H22Z" fill={C.surface} />
    <circle cx="9" cy="32" r="3" fill={C.surface} />
    <path d="M15 33H35" stroke={C.teal} strokeDasharray="3 4" />
    <path d="M9 17Q12 5 27 7L23 3M27 7L23 11" stroke={C.teal} />
  </>,
  'component:slope': <>
    <path d="M5 33L34 7V33Z" fill={C.surface} />
    <path d="M5 33L34 7" stroke={C.teal} strokeWidth="3" />
    <path d="M17 33L26 21L34 33" fill={C.mist} />
  </>,
  'component:slideZone': <FlowReach color={C.teal} />,
  'component:headlamp': <>
    <path d="M6 25V19A10 10 0 0 1 24 13L26 25Z" fill={C.surface} />
    <path d="M5 22H26M12 28V34H24" stroke={C.teal} strokeWidth="3" />
    <path d="M24 15H28V23H24Z" fill={C.amber} />
    <path d="M30 13L36 9M31 19H37M30 25L36 29" stroke={C.amber} />
  </>,
  'component:lightSwarm': <>
    <path d="M5 32Q10 36 17 31M22 8Q27 5 33 8L36 11M36 11L31 11M36 11V6" stroke={C.teal} strokeDasharray="2 4" strokeWidth="1.5" />
    <Firefly x={13} y={16} /><Firefly x={28} y={27} scale={.8} />
  </>,
  'component:glowThread': <>
    <path d="M5 6H35V10H5Z" fill={C.surface} />
    <path d="M11 11V30M20 11V23M29 11V33" stroke={C.coral} />
    <path d="M8 31L11 27L14 31L11 35ZM17 24L20 20L23 24L20 28ZM26 32L29 28L32 32L29 36Z" fill={C.coral} stroke={C.coral} />
  </>,
  'component:crumblingLedge': <>
    <path d="M4 13H36L33 21H7Z" fill={C.surface} />
    <path d="M4 13H36" stroke={C.teal} strokeWidth="3" />
    <path d="M22 13L18 17L24 20L21 25" stroke={C.coral} />
    <path d="M10 27L15 29L12 34L8 31ZM28 29L33 26L34 32Z" fill={C.coral} stroke={C.coral} />
  </>,
  'component:lowArch': <>
    <path d="M4 5H36V15H30V21H25V31H17V26H11V18H4Z" fill={C.surface} />
    <path d="M8 5L18 16L25 5M18 16L25 24" stroke={C.mist} />
    <path d="M11 18V26H17V31H25V21H30" stroke={C.coral} />
  </>,
  'component:fixedLamp': <>
    <path d="M17 8V6A3 3 0 0 1 23 6V8M20 25V34M13 36L16 33H24L27 36" />
    <path d="M11 12L20 8L29 12L26 23L20 27L14 23Z" fill={C.surface} />
    <path d="M20 14L29 12L26 23L20 27Z" fill={C.amber} stroke="none" />
    <path d="M11 12L20 8L29 12L20 15Z" fill={C.teal} />
    <path d="M20 15V26" />
  </>,
  'component:rockfall': <>
    <Reach danger /><path d="M15 8V12M23 5V11" stroke={C.coral} />
    <path d="M16 16L25 14L31 23L25 30L15 26L12 21Z" fill={C.surface} />
    <path d="M16 16L23 23L25 30M23 23L31 23" stroke={C.coral} />
    <path d="M8 29L12 31L9 35L6 32Z" fill={C.coral} stroke={C.coral} />
  </>,
  'component:avalanche': <>
    <Reach danger /><path d="M20 8V15M16 12L20 16L24 12" stroke={C.coral} />
    <path d="M8 29Q6 22 13 22Q13 15 20 18Q27 16 28 23Q35 24 32 30Q20 34 8 29Z" fill={C.surface} />
    <path d="M13 27Q18 24 21 28T30 28" stroke={C.coral} />
  </>,
  'component:blizzard': <>
    <Reach danger /><path d="M32 24H10L15 19M10 24L15 29M27 31H16M23 16H9L13 12" stroke={C.coral} />
    <path d="M28 8V16M24 10L32 14M24 14L32 10" stroke={C.teal} />
  </>,
  'component:climbWall': <>
    <Reach /><path d="M9 11L13 7L19 9L17 13Z M22 21L26 17L32 19L30 23Z M9 31L13 27L19 29L17 33Z" fill={C.surface} />
    <path d="M10 11L17 12M23 21L30 22M10 31L17 32" stroke={C.teal} />
  </>,
  'component:piton': <>
    <path d="M30 5V21M13 10H34L28 16H13Z" fill={C.mist} />
    <circle cx="10" cy="14" r="5" fill={C.surface} />
    <path d="M10 19V27Q10 35 21 35Q30 35 29 27" stroke={C.amber} strokeWidth="2.2" />
    <path d="M8 14H12" stroke={C.teal} />
  </>,
  'component:flameVent': <>
    <path d="M12 29C4 20 18 15 17 5C28 10 24 18 30 15C34 25 28 30 24 30Z" fill={C.coral} />
    <path d="M18 29Q14 23 22 18Q20 24 25 29" fill={C.surface} stroke={C.surface} />
    <path d="M5 33H35V37H5Z" fill={C.mist} />
    <path d="M12 33V36M20 33V36M28 33V36" />
  </>,
  'component:fallZone': <FlowReach color={C.coral} danger />,
  'terrain:solid': <>
    <path d="M5 9H35V35H5Z" fill={C.surface} />
    <path d="M5 9H35V15L29 12L23 15L17 12L11 15L5 12Z" fill={C.teal} />
    <path d="M5 35L15 21L24 35M21 24L28 17L35 26" fill={C.mist} stroke="none" />
  </>,
  'terrain:oneWay': <>
    <path d="M5 12H35L32 19H8Z" fill={C.surface} />
    <path d="M5 12H35" stroke={C.teal} strokeWidth="3" />
    <path d="M20 35V23M15 28L20 23L25 28" stroke={C.teal} />
  </>,
  'terrain:empty': <>
    <rect x="6" y="6" width="28" height="28" rx="1" stroke={C.teal} strokeDasharray="4 4" />
    <path d="M14 20H26" />
  </>,
  'decoration:none': <>
    <path d="M7 26L23 7L34 17L20 34H15Z" fill={C.surface} />
    <path d="M7 26L15 17L27 27L20 34H15Z" fill={C.mist} />
    <path d="M26 34H35M6 9H10M8 7V11" stroke={C.teal} />
  </>,

}

// eslint-disable-next-line react-refresh/only-export-components -- The offline atlas enumerates the same complete icon source as the palette.
export const MATERIAL_ICON_IDS: readonly MaterialIconId[] = Object.freeze(Object.keys(glyphs) as MaterialIconId[])

function ThemedGlyph({ id, theme }: { id: MaterialIconId; theme: NonNullable<MaterialIconProps['theme']> }) {
  const cave = theme.assetPackId === 'glowworm-gouache-v1'
  const alpine = theme.assetPackId === 'alpine-gouache-v1'
  const volcanic = theme.themeId === 'round-door-volcanic'
  const snowy = alpine && theme.themeId !== 'alpine-rain'
  const wood = volcanic ? '#665045' : alpine ? '#9a713d' : '#866c48'
  const stone = volcanic ? '#51484a' : cave ? '#758c83' : '#85858b'
  const metal = volcanic ? '#b37f57' : '#d5b573'
  const light = cave ? '#8fd9c8' : '#f1d18d'
  switch (id) {
    case 'component:flameVent': return <>
      <path d="M7 31L10 25H30L33 31V35H7Z" fill={stone} /><path d="M11 26H29" stroke={metal} strokeWidth="3" />
      <path d="M14 24Q9 19 16 12Q15 18 19 17Q16 9 23 5Q21 12 27 17Q31 22 27 25Z" fill="#eb873e" stroke="#c76d37" />
      <path d="M18 25Q15 22 21 17Q20 21 24 24" fill="#ffde91" stroke="#ffde91" />
      {snowy && <path d="M8 31L12 29L16 31M27 31L30 29L33 31" stroke="#edf2ef" />}
    </>
    case 'component:slideZone': return <FlowReach color={metal} />
    case 'component:fallZone': return <FlowReach color="#cb755d" danger />
    case 'component:compassBridge': return <>
      <circle cx="20" cy="20" r="15" fill={stone} /><circle cx="20" cy="20" r="11" fill="none" stroke={metal} />
      <path d="M5 22H35V26H5Z" fill={wood} /><path d="M10 23V25M17 23V25M24 23V25M31 23V25" stroke={metal} strokeWidth="1" />
      <path d="M20 21L20 10L16 15M20 10L24 15" stroke={light} /><circle cx="20" cy="21" r="2.5" fill={metal} />
      <path d="M3 28V23H7M37 28V23H33" stroke={metal} />
    </>
    case 'component:ferryPlatform': return <>
      <path d="M4 20H36L31 29H9Z" fill={wood} />
      <path d="M5 20H35M10 21L12 26M19 21V27M28 21L26 26" stroke={metal} strokeWidth="1.4" />
      <path d="M3 17V25H7M37 17V25H33" stroke={stone} strokeWidth="2.5" />
      <path d="M8 33Q14 30 20 33Q26 30 32 33" stroke={metal} strokeWidth="1" opacity=".7" />
      <circle cx="20" cy="24" r="2" fill={light} stroke="none" />
      {snowy && <path d="M6 19L13 18L19 19L26 18L34 19" stroke="#edf2ef" strokeWidth="2" />}
    </>
    case 'component:tiltElevator': return <>
      <path d="M7 5V35M33 5V35M5 10H9M31 10H35M5 30H9M31 30H35" stroke={metal} />
      <path d="M11 13H29M12 13V24M28 13V24" stroke={stone} />
      <path d="M8 24H32V29H8Z" fill={wood} /><path d="M14 24V28M21 24V28M28 24V28" stroke={metal} />
      <path d="M17 8L20 5L23 8M17 33L20 36L23 33" stroke={light} />
      {snowy && <path d="M9 23L15 22L20 23L26 22L31 23" stroke="#edf2ef" strokeWidth="2.5" />}
    </>
    case 'component:spikeUp': case 'component:spikeDown': case 'component:spikeLeft': case 'component:spikeRight': {
      const turn = id === 'component:spikeDown' ? 180 : id === 'component:spikeLeft' ? -90 : id === 'component:spikeRight' ? 90 : 0
      return <g transform={`rotate(${turn} 20 20)`}>
        <path d="M9 32L20 5L31 32Z" fill={stone} /><path d="M20 5L18 29L11 32M20 5L25 27" stroke={metal} strokeWidth="1.2" />
        <path d="M8 32H32V35H8Z" fill={volcanic ? stone : alpine ? stone : wood} />
        {snowy && <path d="M8 32L13 30L17 32M25 32L29 30L32 32" stroke="#edf2ef" strokeWidth="1.8" />}
      </g>
    }
    case 'component:gate': return <>
      <path d="M6 35V16Q6 5 20 4Q34 5 34 16V35H28V16Q28 10 20 10Q12 10 12 16V35Z" fill={stone} />
      <path d="M14 15H26V34H14Z" fill={wood} /><path d="M18 16V33M22 16V33M14 22H26M14 29H26" stroke={metal} />
      {snowy && <path d="M7 13Q10 3 20 4Q30 3 33 13L29 11L25 8L20 9L15 8L11 12Z" fill="#edf2ef" stroke="#edf2ef" />}
    </>
    case 'component:railPlatform': return <>
      <path d="M4 29H36M7 26V32M33 26V32" stroke={metal} />
      <path d="M9 17H30V24H9Z" fill={wood} /><path d="M14 18V23M20 18V23M26 18V23" stroke={metal} />
      <circle cx="13" cy="27" r="2" fill={stone} /><circle cx="26" cy="27" r="2" fill={stone} />
      {snowy && <path d="M9 17L14 15L18 17L23 15L30 17" stroke="#edf2ef" strokeWidth="3" />}
    </>
    case 'component:windField': return <>
      <path d="M10 5H5V10M30 5H35V10M5 30V35H10M35 30V35H30" stroke={stone} />
      <path d="M9 13H25Q32 13 30 9Q28 5 25 9M8 20H29Q35 20 33 25Q31 29 28 25M11 28H21" stroke={light} strokeWidth="2.5" />
      <path d="M14 10L17 13L14 16M17 25L20 28L17 31" stroke={metal} />
    </>
    case 'component:stabilityBridge': return <>
      <path d="M4 27H36V31H4Z" fill={wood} /><path d="M10 27V31M17 27V31M24 27V31M31 27V31" stroke={metal} />
      <path d="M5 25L9 16M15 25L20 9M26 25L31 16" stroke={light} strokeDasharray="2 3" />
      <circle cx="20" cy="9" r="4" fill={light} /><path d="M17 9L19 11L23 7" stroke={stone} />
    </>
    case 'component:resonanceSwitch': return <>
      <path d="M12 30L8 18L16 8L27 11L32 25L25 32Z" fill={stone} />
      <path d="M13 20L20 15L27 20L21 27Z" stroke={metal} /><path d="M15 24L20 18L25 23" stroke={light} />
      <path d="M5 16L3 20L5 25M35 16L37 20L35 25" stroke={light} />
    </>
    case 'component:rhythmLock': return <>
      <path d="M7 12H33V33H7Z" fill={volcanic ? stone : wood} /><path d="M11 12V8Q20 3 29 8V12" stroke={metal} />
      {[12, 20, 28].map(x => <circle key={x} cx={x} cy="21" r="2.6" fill={light} />)}
      <path d="M12 29H28M7 16H33" stroke={metal} />
    </>
    default: return <>{glyphs[id]}</>
  }
}

/** Imported Mobile-only material identifiers retain a neutral inspection symbol. */
function UnavailableGlyph() {
  return <><rect x="6" y="6" width="28" height="28" rx="2" strokeDasharray="4 4" /><path d="M14 20H26" /></>
}

/** The palette and offline atlas serialize this same, self-contained SVG. */
export function MaterialIcon({ id, className, theme }: MaterialIconProps) {
  const themed = theme && ['glowworm-gouache-v1', 'alpine-gouache-v1', 'round-door-gouache-v1'].includes(theme.assetPackId) && id.startsWith('component:') && isThemedMechanismKind(id.slice('component:'.length))
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="32" height="32"
    className={className ? `material-icon ${className}` : 'material-icon'} data-material-icon={id}
    data-theme-icon={themed ? theme.themeId ?? theme.assetPackId : undefined}
    aria-hidden="true" focusable="false" fill="none" stroke={C.ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {themed ? <ThemedGlyph id={id} theme={theme} /> : glyphs[id] ?? <UnavailableGlyph />}
  </svg>
}
