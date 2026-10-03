import { roundEntity, roundSprite, roundTerrain } from '../../art/round-door-pack'
import { alpineEntity, alpineSprite, drawAlpineTerrain } from '../../art/alpine-pack'
import { gouacheEntity, gouacheSprite } from '../../art/gouache-pack'
import { drawGouacheTerrain } from '../../art/gouache-terrain'
import type { ComponentKind, DecorationKind, GridPoint, GridRect, LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import { TILE, OVERVIEW_ZOOM } from './viewport'
import { drawPaperPlatform, drawPaperSpike, drawPaperSprite, ledgeArtMask, solidArtMask, spikeHasSolidBacking } from '../../art/paper-atlas'
import { decorationVisibility } from '../../art/decoration-visibility'
import { drawPaperAuthoringMark } from '../../art/paper-authoring-marks'
import { mapOverview } from './map-overview'
import { drawAlpineModules } from '../../art/alpine-modules'
import { isCaveScene } from '../../art/cave-scene'
import type { SurfaceSize, Viewport } from './viewport'

// Text palette symbols accompany shared Paper Theatre vector resources.
// Document geometry, hit testing and simulation remain independent.
export const PAPER = { ink: '#223c42', paper: '#f0e6d2', mist: '#b9cdcb', moss: '#5c8b7a', light: '#eab85f', danger: '#aa5250' }
export const SYMBOLS: Record<ComponentKind, string> = {
  flameVent: '♨', rockfall: '⬟', avalanche: '❄', blizzard: '≋', climbWall: '⋮', piton: '⚓', fallZone: '⇣',
  playerSpawn: '↟', goal: '◡', checkpoint: '◇', spikeUp: '▲', spikeDown: '▼', spikeLeft: '◀', spikeRight: '▶',
  gate: 'Ⅱ', railPlatform: '↔', windField: '≋', stabilityBridge: '═', resonanceSwitch: '◉', prismWheel: '✧', compassBeacon: '✣', compassBridge: '⊕',
  ferryPlatform: '⛵', tiltElevator: '↕', prismBridge: '⟐',
  echoBellows: '◖', rhythmLock: '♫', pitchBloom: '♧', colourLens: '◈', shadowGate: '◐', proximityWard: '◌', ambientBloom: '☼', pressureLift: '↕', regionStar: '✦', quietCrystal: '⋄', foldingBridge: '⌐', slope: '◢', slideZone: '»', headlamp: '◁', lightSwarm: '✧', glowThread: '│', sideCurrent: '≈', crumblingLedge: '▱', lowArch: '∩', fixedLamp: '☼',
}
export interface RenderOverlay {
  selectedIds: readonly string[]
  grid: boolean
  back: boolean
  front: boolean
  links: boolean
  activation?: boolean
  activationPlacement?: GridRect | null
  points?: readonly GridPoint[]
  region?: GridRect | null
  hover?: GridPoint | null
  placement?: { entity: LevelEntity; valid: boolean } | null
  move?: { ids: readonly string[]; dx: number; dy: number }
}
function decoration(ctx: CanvasRenderingContext2D, kind: DecorationKind, x: number, y: number, hidden: boolean, diagnostic: boolean) {
  if (kind === 'none') return
  if (hidden) {
    if (diagnostic) {
      // A small crossed leaf identifies the original editable cell, rather
      // than moving the author's decoration to an unrelated part of the map.
      ctx.save(); ctx.strokeStyle = '#223c4266'; ctx.lineWidth = 1.4
      ctx.beginPath(); ctx.ellipse(x + 16, y + 16, 5, 8, Math.PI / 4, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x + 9, y + 23); ctx.lineTo(x + 23, y + 9); ctx.moveTo(x + 10, y + 10); ctx.lineTo(x + 22, y + 22); ctx.stroke(); ctx.restore()
    }
    return
  }
  drawPaperSprite(ctx, kind, x, y, 32, 32)
}
function activationArea(ctx: CanvasRenderingContext2D, area: GridRect, selected: boolean) {
  const x = area.x * TILE, y = area.y * TILE, width = area.width * TILE, height = area.height * TILE
  ctx.save(); ctx.fillStyle = selected ? '#eab85f35' : '#eab85f16'; ctx.fillRect(x, y, width, height)
  ctx.strokeStyle = selected ? PAPER.light : '#9b763da6'; ctx.lineWidth = selected ? 2.5 : 1.5
  ctx.setLineDash(selected ? [6, 4] : [3, 5]); ctx.strokeRect(x, y, width, height); ctx.setLineDash([])
  for (const [dx, dy, sx, sy] of [[0, 0, 1, 1], [width, 0, -1, 1], [0, height, 1, -1], [width, height, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(x + dx + sx * 9, y + dy); ctx.lineTo(x + dx, y + dy); ctx.lineTo(x + dx, y + dy + sy * 9); ctx.stroke()
  }
  ctx.restore()
}
function polygon(ctx: CanvasRenderingContext2D, points: readonly (readonly [number, number])[], colour: string) {
  ctx.fillStyle = colour; ctx.beginPath(); points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke()
}
function vehicleTrack(ctx: CanvasRenderingContext2D, item: LevelEntity, visibleTop = 0, visibleBottom = Infinity) {
  if (!item.track.length) return
  const w = item.width * TILE
  ctx.save(); ctx.strokeStyle = PAPER.moss; ctx.lineWidth = 2
  if (item.kind === 'ferryPlatform') {
    ctx.setLineDash([4, 5]); ctx.beginPath()
    item.track.forEach((point, index) => index ? ctx.lineTo(point.x * TILE + w / 2, point.y * TILE + 20) : ctx.moveTo(point.x * TILE + w / 2, point.y * TILE + 20)); ctx.stroke(); ctx.setLineDash([])
    // Two visible clamp blocks at each berth belong to this vehicle prefab.
    for (const point of [item.track[0], item.track.at(-1)!]) for (const side of [4, w - 12]) {
      const x = point.x * TILE + side; const y = point.y * TILE
      ctx.fillStyle = PAPER.paper; ctx.fillRect(x, y + 12, 8, 16); ctx.strokeRect(x, y + 12, 8, 16)
      ctx.fillStyle = PAPER.light; ctx.fillRect(x - 2, y + 9, 12, 5)
    }
  } else {
    const x = item.x * TILE; const top = Math.min(...item.track.map(point => point.y)) * TILE; const bottom = Math.max(...item.track.map(point => point.y)) * TILE + 12
    for (const rail of [x - 4, x + w + 4]) {
      ctx.beginPath(); ctx.moveTo(rail, top); ctx.lineTo(rail, bottom); ctx.stroke()
      for (let y = Math.max(top, Math.floor(visibleTop / TILE) * TILE); y <= Math.min(bottom, visibleBottom); y += TILE) { ctx.beginPath(); ctx.moveTo(rail - 3, y); ctx.lineTo(rail + 3, y); ctx.stroke() }
    }
    for (const y of [top, bottom]) { ctx.fillStyle = PAPER.light; ctx.fillRect(x - 7, y - 3, 10, 6); ctx.fillRect(x + w - 3, y - 3, 10, 6) }
  }
  ctx.restore()
}
function prismPrefab(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const deckY = y + 2 * TILE; const mirrorX = x + 24; const receiverX = x + w - 24; const lensY = y + 29
  // The transparent deck is an authoring outline. It becomes load-bearing only
  // after the runtime completes its alignment hold and permanent latch.
  ctx.fillStyle = '#f0e6d244'; ctx.fillRect(x, deckY, w, 12)
  ctx.strokeStyle = PAPER.moss; ctx.setLineDash([5, 4]); ctx.strokeRect(x, deckY, w, 12); ctx.setLineDash([])
  for (const end of [mirrorX, receiverX]) {
    ctx.strokeStyle = PAPER.moss; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(end, lensY + 12); ctx.lineTo(end, deckY); ctx.stroke()
    ctx.fillStyle = PAPER.paper; ctx.fillRect(end - 13, deckY - 7, 26, 7); ctx.strokeRect(end - 13, deckY - 7, 26, 7)
  }
  ctx.strokeStyle = PAPER.light; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x + 2, lensY); ctx.lineTo(mirrorX, lensY); ctx.lineTo(receiverX - 12, y + 7); ctx.stroke()
  ctx.lineWidth = 1; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(mirrorX, lensY); ctx.lineTo(receiverX, lensY); ctx.stroke(); ctx.setLineDash([])
  ctx.strokeStyle = PAPER.ink; ctx.fillStyle = PAPER.mist; ctx.lineWidth = 2
  ctx.save(); ctx.translate(mirrorX, lensY); ctx.rotate(-Math.PI / 5); ctx.fillRect(-4, -18, 8, 36); ctx.strokeRect(-4, -18, 8, 36); ctx.restore()
  ctx.beginPath(); ctx.arc(receiverX, lensY, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = PAPER.light; ctx.beginPath(); ctx.arc(receiverX, lensY, 5, 0, Math.PI * 2); ctx.fill()
}
function entity(ctx: CanvasRenderingContext2D, item: Pick<LevelEntity, 'kind' | 'x' | 'y' | 'width' | 'height'> & Partial<Pick<LevelEntity, 'parameters' | 'definitionVersion'>>, selected: boolean, onSolid = false, backedBySolid = false) {
  const x = item.x * TILE; const y = item.y * TILE; const w = item.width * TILE; const h = item.height * TILE
  const kind = item.kind
  ctx.strokeStyle = PAPER.ink; ctx.lineWidth = 1.5
  if (['slope','slideZone','headlamp','lightSwarm','glowThread','sideCurrent','crumblingLedge','lowArch','fixedLamp'].includes(kind)) {
    if (!gouacheEntity(ctx, item)) {
      ctx.fillStyle = PAPER.moss; ctx.fillRect(x, y, w, Math.min(h, 20))
      ctx.fillStyle = PAPER.ink; ctx.font = '11px sans-serif'; ctx.fillText(kind, x + 3, y + 14)
    }
  } else if (kind.startsWith('spike')) {
    drawPaperSpike(ctx, kind, x, y, onSolid, backedBySolid, (item.definitionVersion ?? 1) >= 2)
  } else if (kind === 'playerSpawn') {
    drawPaperSprite(ctx, 'traveller-idle-0', x, y - 6, 40, 40)
  } else if (kind === 'checkpoint') {
    drawPaperSprite(ctx, 'checkpoint-unlit', x, y)
  } else if (kind === 'goal') {
    drawPaperSprite(ctx, 'goal', x - 8, y - 32)
  } else if (kind === 'windField') {
    ctx.fillStyle = '#b9cdcb66'; ctx.fillRect(x, y, w, h); ctx.setLineDash([5, 4]); ctx.strokeRect(x + 1, y + 1, w - 2, h - 2); ctx.setLineDash([])
    for (let row = 0; row < h; row += TILE) for (let column = 0; column < w; column += TILE) drawPaperSprite(ctx, item.parameters?.axis === 'vertical' ? 'wind-up' : 'wind-right', x + column, y + row)
  } else if (kind === 'ferryPlatform') {
    polygon(ctx, [[x + 2, y + 9], [x + w - 2, y + 9], [x + w - 17, y + 29], [x + 17, y + 29]], PAPER.paper)
    polygon(ctx, [[x + 9, y + 10], [x + w / 2, y + 26], [x + w - 9, y + 10]], PAPER.mist)
    drawPaperPlatform(ctx, x, y, w)
    ctx.strokeStyle = PAPER.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w - 18, y + 12); ctx.lineTo(x + w - 9, y + 27); ctx.stroke()
    ctx.fillStyle = PAPER.light; ctx.fillRect(x + w / 2 - 8, y + 16, 16, 5)
  } else if (kind === 'tiltElevator') {
    drawPaperPlatform(ctx, x, y, w)
    ctx.strokeStyle = PAPER.ink; ctx.lineWidth = 2
    for (const end of [x + 6, x + w - 6]) { ctx.fillStyle = PAPER.mist; ctx.beginPath(); ctx.arc(end, y + 19, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
    ctx.fillStyle = PAPER.light; ctx.font = '19px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('↕', x + w / 2, y + 29); ctx.textAlign = 'start'
  } else if (kind === 'prismBridge') {
    prismPrefab(ctx, x, y, w)
  } else if (kind === 'railPlatform' || kind === 'pressureLift' || kind === 'stabilityBridge') {
    drawPaperPlatform(ctx, x, y, w)
    if (kind !== 'railPlatform') drawPaperSprite(ctx, `sign-${kind}`, x + w / 2 - 9, y + 12, 18, 18)
  } else if (kind === 'compassBridge') {
    const cx = x + w / 2; const cy = y + h / 2 + 6
    const directions: Record<string, number> = { north: 0, east: 250, south: 500, west: 750 }
    const target = directions[String(item.parameters?.direction ?? 'north')] ?? 0
    const tolerance = Number(item.parameters?.toleranceDegrees ?? 30) * Math.PI / 180
    ctx.strokeStyle = PAPER.moss; ctx.lineWidth = 1; ctx.setLineDash([6, 8]); ctx.beginPath()
    ctx.moveTo(x, cy - 6); ctx.lineTo(x + w, cy - 6); ctx.stroke(); ctx.setLineDash([])
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-Math.PI / 3)
    drawPaperSprite(ctx, 'compass-bridge-deck', -w / 2, -6, w, 12); ctx.restore()
    drawPaperSprite(ctx, 'compass-bridge-ring', x, y, w, h)
    ctx.strokeStyle = PAPER.light; ctx.lineWidth = 5; ctx.beginPath()
    ctx.arc(cx, cy, 122, target * Math.PI / 500 - Math.PI / 2 - tolerance, target * Math.PI / 500 - Math.PI / 2 + tolerance); ctx.stroke()
    drawPaperSprite(ctx, 'compass-bridge-hub', cx - 16, cy - 16, 32, 32)
    for (const end of [x + 22, x + w - 38]) drawPaperSprite(ctx, 'compass-bridge-clasp-open', end, cy + 13, 16, 24)
  } else if (kind === 'foldingBridge') {
    const leftFold = item.parameters?.foldDirection === 'left'
    const hinge = leftFold ? x + w : x
    // The pale swept quarter and dashed landing span are authoring guides.
    ctx.fillStyle = '#eab85f18'; ctx.fillRect(x, y - w, w, w + 12)
    ctx.strokeStyle = PAPER.moss; ctx.setLineDash([5, 4]); ctx.strokeRect(x, y, w, 12)
    ctx.beginPath(); ctx.arc(hinge, y, w, -Math.PI / 2, leftFold ? -Math.PI : 0, leftFold); ctx.stroke(); ctx.setLineDash([])
    ctx.save(); ctx.translate(hinge, y); ctx.rotate(-Math.PI / 2); if (leftFold) ctx.scale(1, -1)
    drawPaperPlatform(ctx, 0, 0, w); ctx.restore()
    ctx.fillStyle = PAPER.ink; ctx.beginPath(); ctx.arc(hinge, y, 5, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = PAPER.moss; ctx.font = '16px sans-serif'; ctx.fillText(leftFold ? '←' : '→', x + w / 2 - 8, y + 28)
  } else if (kind === 'gate') {
    for (let row = 0; row < item.height; row++) for (let column = 0; column < item.width; column++) drawPaperSprite(ctx, 'gate', x + column * TILE, y + row * TILE)
  } else {
    drawPaperSprite(ctx, 'badge', x, y, w, h)
    if (!drawPaperAuthoringMark(ctx, kind, x + w / 2 - 13, y + h / 2 - 13, 26, item.parameters)) {
      drawPaperSprite(ctx, `sign-${kind}`, x + w / 2 - 13, y + h / 2 - 13, 26, 26)
    }
  }
  if (selected) { ctx.strokeStyle = PAPER.ink; ctx.lineWidth = 2; ctx.strokeRect(x - 2, y - 2, w + 4, h + 4); ctx.fillStyle = PAPER.light; for (const [dx, dy] of [[0, 0], [w, 0], [0, h], [w, h]]) ctx.fillRect(x + dx - 3, y + dy - 3, 6, 6) }
}

export function renderPaperMap(ctx: CanvasRenderingContext2D, size: SurfaceSize, view: Viewport, document: LevelDocumentV2, overlay: RenderOverlay) {
  ctx.clearRect(0, 0, size.width, size.height)
  ctx.fillStyle = '#d8d6c9'; ctx.fillRect(0, 0, size.width, size.height)
  ctx.save(); ctx.translate(view.x, view.y); ctx.scale(view.scale, view.scale)
  const { width, height } = document.dimensions
  const round = document.assetPackId === 'round-door-gouache-v1'
  const alpine = document.assetPackId === 'alpine-gouache-v1'
  const gouache = round || alpine || document.assetPackId === 'glowworm-gouache-v1'
  const cave = isCaveScene(document)
  const mapW = width * TILE; const mapH = height * TILE
  ctx.fillStyle = PAPER.paper; ctx.fillRect(0, 0, mapW, mapH)
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, mapW, mapH); ctx.clip()
  const x0 = Math.max(0, Math.floor(-view.x / view.scale / TILE)); const x1 = Math.min(width, Math.ceil((size.width - view.x) / view.scale / TILE))
  const y0 = Math.max(0, Math.floor(-view.y / view.scale / TILE)); const y1 = Math.min(height, Math.ceil((size.height - view.y) / view.scale / TILE))
  const overview = view.scale < OVERVIEW_ZOOM ? mapOverview(document, overlay.back, overlay.front) : null
  // High-detail backgrounds visit visible repeats only. Low zoom uses one
  // cached structural overview instead of thousands of tiny sprite draws.
  if (overview) {
    if (document.alpineBackground) drawAlpineModules(ctx, document, {top:y0*TILE,bottom:y1*TILE})
    ctx.imageSmoothingEnabled = false; ctx.drawImage(overview, 0, 0, mapW, mapH)
  }
  else {
    ctx.fillStyle = '#AC9DC5'; ctx.fillRect(0, 0, mapW, mapH)
    if (round) { ctx.fillStyle = document.themeId === 'round-door-pastoral' ? '#8ba9ab' : '#6b6477'; ctx.fillRect(0,0,mapW,mapH); roundSprite(ctx,document.themeId === 'round-door-pastoral'?'village-day':'cinder-distance',0,0,mapW,mapH) }
    else if (alpine) {
      if (document.alpineBackground) drawAlpineModules(ctx, document, {top:y0*TILE,bottom:y1*TILE})
      else { const repeat = mapW * 2/3; for (let y = Math.floor(y0*TILE / repeat)*repeat; y < y1*TILE; y += repeat) alpineSprite(ctx, document.themeId === 'alpine-rain' ? 'rain-background' : 'snow-background', 0, y, mapW, repeat) }
    }
    else if (gouache) gouacheSprite(ctx, cave ? 'cave-background' : 'pasture-background', 0, 0, mapW, mapH)
    else for (let x = Math.floor(x0*TILE / 512)*512; x < x1*TILE; x += 512) drawPaperSprite(ctx, 'backdrop', x, mapH - 256)
  }
  const decorationPolicy = decorationVisibility(document)
  const drawDecoration = (layer: 'back' | 'front', x: number, y: number) => {
    const index = y * width + x, kind = document.decorations[layer][index]
    decoration(ctx, kind, x * TILE, y * TILE, decorationPolicy.hiddenReason(kind, index) !== null, false)
  }
  const drawEntity = (item: LevelEntity, selected: boolean, preview = false) => {
    if (gouache && item.kind === 'slope') {
      // Placed slopes already belong to the continuous terrain pass. A ghost
      // needs its own slope-only pass so it keeps the same fill and surface.
      if (preview && round) roundTerrain(ctx,{...document,terrain:Array(document.terrain.length).fill('empty'),entities:[item]},{left:item.x*TILE,top:item.y*TILE,right:(item.x+item.width)*TILE,bottom:(item.y+item.height)*TILE})
      else if (preview && alpine) drawAlpineTerrain(ctx, { ...document, terrain: Array(document.terrain.length).fill('empty'), entities: [item] }, { left: item.x*TILE, top: item.y*TILE, right:(item.x+item.width)*TILE, bottom:(item.y+item.height)*TILE })
      else if (preview) drawGouacheTerrain(ctx, { ...document, terrain: Array(document.terrain.length).fill('empty'), entities: [item] }, cave ? 'limestone' : 'pasture', {
        left: item.x * TILE, top: item.y * TILE, right: (item.x + item.width) * TILE, bottom: (item.y + item.height) * TILE,
      })
    } else if (!gouache || !(round ? roundEntity(ctx,item) : alpine ? alpineEntity(ctx, item, undefined, undefined, document.themeId === 'alpine-rain') : gouacheEntity(ctx, item))) {
      entity(ctx, item, selected, document.terrain[item.y * width + item.x] === 'solid', spikeHasSolidBacking(document.terrain, width, item.x, item.y, item.kind))
    }
    if (selected && gouache) { ctx.strokeStyle = '#e4c58c'; ctx.lineWidth = 2; ctx.strokeRect(item.x * TILE - 2, item.y * TILE - 2, item.width * TILE + 4, item.height * TILE + 4) }
  }
  if (!overview) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const index = y * width + x; const kind = document.terrain[index]; const px = x * TILE; const py = y * TILE
      if (overlay.back) drawDecoration('back', x, y)
      if (!gouache && kind === 'solid') drawPaperSprite(ctx, `solid-${solidArtMask(document.terrain, width, x, y)}`, px, py)
      else if (!gouache && kind === 'oneWay') drawPaperSprite(ctx, `ledge-${ledgeArtMask(document.terrain, width, x, y)}`, px, py)
    }
    if (round) { roundTerrain(ctx,document,{left:x0*TILE,top:y0*TILE,right:x1*TILE,bottom:y1*TILE}) }
    else if (alpine) {
      drawAlpineTerrain(ctx, document, {left:x0*TILE,top:y0*TILE,right:x1*TILE,bottom:y1*TILE})
    }
    else if (gouache) drawGouacheTerrain(ctx, document, cave ? 'limestone' : 'pasture', { left: x0*TILE, top: y0*TILE, right: x1*TILE, bottom: y1*TILE })

  }

  if (overlay.grid && view.scale >= .3) {
    ctx.beginPath(); ctx.strokeStyle = '#223c4217'; ctx.lineWidth = 1 / view.scale
    for (let x = x0; x <= x1; x++) { ctx.moveTo(x * TILE, y0 * TILE); ctx.lineTo(x * TILE, y1 * TILE) }
    for (let y = y0; y <= y1; y++) { ctx.moveTo(x0 * TILE, y * TILE); ctx.lineTo(x1 * TILE, y * TILE) } ctx.stroke()
  }
  // Foreground paper stays below interactive silhouettes and hazard warnings.
  if (!overview && overlay.front) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) drawDecoration('front', x, y)
  if (overlay.grid && view.scale >= .3) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const index = y * width + x
    for (const layer of ['back', 'front'] as const) {
      const kind = document.decorations[layer][index]
      if (overlay[layer] && decorationPolicy.hiddenReason(kind, index)) {
        decoration(ctx, kind, x * TILE, y * TILE, true, true); break
      }
    }
  }
  for (const item of document.entities) {
    const selected = overlay.selectedIds.includes(item.id)
    const trackVisible = item.track.length && Math.min(...item.track.map(p => p.x)) <= x1 && Math.max(...item.track.map(p => p.x)) + item.width >= x0 && Math.min(...item.track.map(p => p.y)) <= y1 && Math.max(...item.track.map(p => p.y)) + item.height >= y0
    if (!overview && trackVisible && (item.kind === 'ferryPlatform' || item.kind === 'tiltElevator')) vehicleTrack(ctx, item, y0*TILE, y1*TILE)
    else if (!overview && trackVisible) { ctx.strokeStyle = PAPER.ink; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]); ctx.beginPath(); item.track.forEach((point, index) => index ? ctx.lineTo((point.x + .5) * TILE, (point.y + .5) * TILE) : ctx.moveTo((point.x + .5) * TILE, (point.y + .5) * TILE)); ctx.stroke(); ctx.setLineDash([]) }
    if ((selected || overlay.activation) && item.activation) activationArea(ctx, item.activation, selected)
    if (item.x + item.width >= x0 && item.x <= x1 && item.y + item.height >= y0 && item.y - (item.kind === 'foldingBridge' ? item.width : 0) <= y1) {
      if (!overview) drawEntity(item, selected)
      else if (selected) { ctx.strokeStyle = PAPER.light; ctx.lineWidth = 2 / view.scale; ctx.strokeRect(item.x*TILE, item.y*TILE, item.width*TILE, item.height*TILE) }
    }
  }
  if (overlay.links) {
    const byId = new Map(document.entities.map(item => [item.id, item]))
    ctx.strokeStyle = PAPER.danger; ctx.fillStyle = PAPER.danger; ctx.lineWidth = 1.5
    for (const link of document.links) {
      const from = byId.get(link.from)!; const to = byId.get(link.to)!
      const a = [(from.x + from.width / 2) * TILE, (from.y + from.height / 2) * TILE]; const b = [(to.x + to.width / 2) * TILE, (to.y + to.height / 2) * TILE]
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.bezierCurveTo(a[0], a[1] - 50, b[0], b[1] - 50, b[0], b[1]); ctx.stroke(); ctx.beginPath(); ctx.arc(b[0], b[1], 3, 0, Math.PI * 2); ctx.fill()
    }
  }
  ctx.globalAlpha = .4; ctx.fillStyle = PAPER.light
  for (const point of overlay.points ?? []) ctx.fillRect(point.x * TILE, point.y * TILE, TILE, TILE)
  if (overlay.region) { const area = overlay.region; ctx.fillRect(area.x * TILE, area.y * TILE, area.width * TILE, area.height * TILE) }
  if (overlay.move) for (const item of document.entities) if (overlay.move.ids.includes(item.id)) drawEntity({ ...item, x: item.x + overlay.move.dx, y: item.y + overlay.move.dy }, true, true)
  if (overlay.placement) {
    const ghost = overlay.placement.entity
    ctx.save(); ctx.globalAlpha = .65
    if (ghost.kind === 'ferryPlatform' || ghost.kind === 'tiltElevator') vehicleTrack(ctx, ghost, y0*TILE, y1*TILE)
    else if (ghost.track.length) { ctx.strokeStyle = overlay.placement.valid ? PAPER.moss : PAPER.danger; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ghost.track.forEach((point, index) => index ? ctx.lineTo((point.x + .5) * TILE, (point.y + .5) * TILE) : ctx.moveTo((point.x + .5) * TILE, (point.y + .5) * TILE)); ctx.stroke() }
    if (ghost.activation) {
      activationArea(ctx, ghost.activation, true)
      if (ghost.kind === 'ferryPlatform' || ghost.kind === 'tiltElevator') {
        ctx.save(); ctx.fillStyle = '#eab85f22'; ctx.strokeStyle = PAPER.light; ctx.setLineDash([3, 5]); ctx.lineWidth = 1.5
        for (let index = 1; index < ghost.track.length; index++) {
          const from = ghost.track[index - 1], to = ghost.track[index]
          const area = { x: ghost.activation.x + Math.min(from.x, to.x) - ghost.x, y: ghost.activation.y + Math.min(from.y, to.y) - ghost.y,
            width: ghost.activation.width + Math.abs(to.x - from.x), height: ghost.activation.height + Math.abs(to.y - from.y) }
          ctx.fillRect(area.x * TILE, area.y * TILE, area.width * TILE, area.height * TILE)
          ctx.strokeRect(area.x * TILE, area.y * TILE, area.width * TILE, area.height * TILE)
          ctx.strokeRect((ghost.activation.x + to.x - ghost.x)*TILE, (ghost.activation.y + to.y - ghost.y)*TILE, ghost.activation.width*TILE, ghost.activation.height*TILE)
        }
        ctx.restore()
      }
    }
    drawEntity(ghost, false, true)
    ctx.globalAlpha = 1; ctx.strokeStyle = overlay.placement.valid ? PAPER.moss : PAPER.danger; ctx.lineWidth = 3 / view.scale; ctx.setLineDash([6 / view.scale, 4 / view.scale]); ctx.strokeRect(ghost.x * TILE, ghost.y * TILE, ghost.width * TILE, ghost.height * TILE)
    ctx.restore()
  }
  ctx.globalAlpha = 1
  if (overlay.activationPlacement) activationArea(ctx, overlay.activationPlacement, true)
  if (overlay.hover) { ctx.strokeStyle = PAPER.ink; ctx.lineWidth = 1 / view.scale; ctx.strokeRect(overlay.hover.x * TILE, overlay.hover.y * TILE, TILE, TILE) }
  ctx.restore(); ctx.strokeStyle = '#223c424d'; ctx.lineWidth = 1 / view.scale; ctx.strokeRect(0, 0, mapW, mapH); ctx.restore()
}
