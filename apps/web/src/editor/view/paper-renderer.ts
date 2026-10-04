import { roundEntity, roundSprite, roundTerrain } from '../../art/round-door-pack'
import { alpineEntity, alpineSprite, drawAlpineTerrain } from '../../art/alpine-pack'
import { gouacheEntity, gouacheSprite } from '../../art/gouache-pack'
import { drawGouacheTerrain } from '../../art/gouache-terrain'
import { drawFlameVentPreview } from '../../art/flame-vent'
import { drawThemedMechanism, isThemedMechanismKind, themedMechanismBounds } from '../../art/themed-mechanisms'
import type { DecorationKind, GridPoint, GridRect, LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import { isMovingMarkedShore, markedShoreBounds } from '@journalocracy/contracts'
import { TILE, OVERVIEW_ZOOM } from './viewport'
import { drawPaperPlatform, drawPaperSpike, drawPaperSprite, spikeHasSolidBacking } from '../../art/paper-atlas'
import { drawPaperSlope, drawPaperTerrain } from '../../art/paper-terrain'
import { drawPaperHazard, isPaperHazardKind } from '../../art/paper-hazards'
import { drawPaperJourney, isPaperJourneyKind, paperJourneyVisible } from '../../art/paper-journey'
import { drawPaperLightMaterial, isPaperLightMaterialKind, paperLightMaterialBounds } from '../../art/paper-light-materials'
import { decorationVisibility } from '../../art/decoration-visibility'
import { drawPaperAuthoringMark } from '../../art/paper-authoring-marks'
import { mapOverview } from './map-overview'
import { drawAlpineModules } from '../../art/alpine-modules'
import { isCaveScene } from '../../art/cave-scene'
import { lowArchSolidRects } from '../core/spike-attachment'
import type { SurfaceSize, Viewport } from './viewport'

export const PAPER = { ink: '#223c42', paper: '#f0e6d2', mist: '#b9cdcb', moss: '#5c8b7a', light: '#eab85f', danger: '#aa5250' }
export interface ConnectionOverlay {
  readonly sourceId: string
  readonly targetIds: readonly string[]
  readonly targetId: string | null
  readonly valid?: boolean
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
  move?: { ids: readonly string[]; dx: number; dy: number; entities?: readonly LevelEntity[]; valid?: boolean }
  connection?: ConnectionOverlay | null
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
function hangingRock(ctx: CanvasRenderingContext2D, item: LevelEntity, selected: boolean, texture: (x: number, y: number, w: number, h: number) => unknown, valid?: boolean) {
  const columns = lowArchSolidRects(item)
  if (!columns.length) return
  const left = columns[0].left * TILE, right = columns.at(-1)!.right * TILE
  const bottom = Math.max(...columns.map(column => column.bottom)) * TILE
  // The hanging mass is physical from the map ceiling, not just inside the
  // authored anchor. Use the same fractional faces as spike attachment.
  ctx.save(); ctx.beginPath()
  for (const column of columns) ctx.rect(column.left * TILE, column.top * TILE, (column.right - column.left) * TILE, (column.bottom - column.top) * TILE)
  ctx.clip(); ctx.fillStyle = '#344f4a'; ctx.fillRect(left, 0, right - left, bottom)
  texture(left, 0, right - left, bottom); ctx.restore()
  ctx.save(); ctx.strokeStyle = valid === false ? PAPER.danger : valid === true ? PAPER.moss : selected ? PAPER.light : PAPER.ink; ctx.lineWidth = valid !== undefined ? 3 : selected ? 2 : 1
  ctx.beginPath(); ctx.moveTo(left, 0); ctx.lineTo(left, columns[0].bottom * TILE)
  for (const [index, column] of columns.entries()) {
    ctx.lineTo(column.right * TILE, column.bottom * TILE)
    const next = columns[index + 1]
    if (next) ctx.lineTo(column.right * TILE, next.bottom * TILE)
  }
  ctx.lineTo(right, 0); ctx.closePath(); ctx.stroke(); ctx.restore()
}
function entity(ctx: CanvasRenderingContext2D, item: Pick<LevelEntity, 'kind' | 'x' | 'y' | 'width' | 'height'> & Partial<Pick<LevelEntity, 'parameters' | 'definitionVersion'>>, selected: boolean, onSolid = false, backedBySolid = false) {
  const x = item.x * TILE; const y = item.y * TILE; const w = item.width * TILE; const h = item.height * TILE
  const kind = item.kind
  ctx.strokeStyle = PAPER.ink; ctx.lineWidth = 1.5
  if (['slideZone','headlamp','lightSwarm','glowThread','sideCurrent','crumblingLedge','lowArch','fixedLamp'].includes(kind)) {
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
  } else if (kind === 'flameVent') {
    drawFlameVentPreview(ctx, item)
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
  const drawEntity = (item: LevelEntity, selected: boolean, preview = false, valid?: boolean, previewDocument = document) => {
    if (gouache && isThemedMechanismKind(item.kind)) {
      drawThemedMechanism(ctx, previewDocument, item, {
        view: { left: x0*TILE, top: y0*TILE, right: x1*TILE, bottom: y1*TILE },
        outline: valid === false ? PAPER.danger : valid === true ? PAPER.moss : undefined,
      })
    } else if (!gouache && isPaperHazardKind(item.kind)) {
      drawPaperHazard(ctx, item, { left: x0*TILE, top: y0*TILE, right: x1*TILE, bottom: y1*TILE }, {
        outline: valid === false ? PAPER.danger : valid === true ? PAPER.moss : selected ? PAPER.light : undefined,
      })
    } else if (!gouache && isPaperLightMaterialKind(item.kind)) {
      drawPaperLightMaterial(ctx, item, { left: x0*TILE, top: y0*TILE, right: x1*TILE, bottom: y1*TILE }, {
        outline: valid === false ? PAPER.danger : valid === true ? PAPER.moss : selected ? PAPER.light : undefined,
      })
    } else if (!gouache && isPaperJourneyKind(item.kind)) {
      drawPaperJourney(ctx, item, { left: x0*TILE, top: y0*TILE, right: x1*TILE, bottom: y1*TILE }, {
        outline: valid === false ? PAPER.danger : valid === true ? PAPER.moss : selected ? PAPER.light : undefined,
        showReach: selected || preview,
      })
    } else if (item.kind === 'lowArch') {
      hangingRock(ctx, item, selected, (x, y, w, h) => round
        ? roundSprite(ctx, document.themeId === 'round-door-pastoral' ? 'grass-fill' : 'ash-fill', x, y, w, h)
        : alpine ? alpineSprite(ctx, 'rock-fill', x, y, w, h) : gouacheSprite(ctx, 'cave-fill', x, y, w, h), valid)
    } else if (item.kind === 'slope') {
      // Placed slopes already belong to the continuous terrain pass. A ghost
      // needs its own slope-only pass so it keeps the same fill and surface.
      if (preview && !gouache) drawPaperSlope(ctx, previewDocument, item, { left: x0*TILE, top: y0*TILE, right: x1*TILE, bottom: y1*TILE })
      else if (preview && round) roundTerrain(ctx,{...document,terrain:Array(document.terrain.length).fill('empty'),entities:[item]},{left:item.x*TILE,top:item.y*TILE,right:(item.x+item.width)*TILE,bottom:(item.y+item.height)*TILE})
      else if (preview && alpine) drawAlpineTerrain(ctx, { ...document, terrain: Array(document.terrain.length).fill('empty'), entities: [item] }, { left: item.x*TILE, top: item.y*TILE, right:(item.x+item.width)*TILE, bottom:(item.y+item.height)*TILE })
      else if (preview) drawGouacheTerrain(ctx, { ...document, terrain: Array(document.terrain.length).fill('empty'), entities: [item] }, cave ? 'limestone' : 'pasture', {
        left: item.x * TILE, top: item.y * TILE, right: (item.x + item.width) * TILE, bottom: (item.y + item.height) * TILE,
      })
    } else if (!gouache || !(round ? roundEntity(ctx,item) : alpine ? alpineEntity(ctx, item, undefined, undefined, document.themeId === 'alpine-rain') : gouacheEntity(ctx, item))) {
      entity(ctx, item, selected, document.terrain[item.y * width + item.x] === 'solid', spikeHasSolidBacking(document.terrain, width, item.x, item.y, item.kind))
    }
    if (selected && (gouache || isPaperHazardKind(item.kind) || isPaperJourneyKind(item.kind) || isPaperLightMaterialKind(item.kind) || item.kind === 'slope')) { ctx.strokeStyle = '#e4c58c'; ctx.lineWidth = 2; ctx.strokeRect(item.x * TILE - 2, item.y * TILE - 2, item.width * TILE + 4, item.height * TILE + 4) }
  }
  if (!overview) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (overlay.back) drawDecoration('back', x, y)
    }
    if (round) { roundTerrain(ctx,document,{left:x0*TILE,top:y0*TILE,right:x1*TILE,bottom:y1*TILE}) }
    else if (alpine) {
      drawAlpineTerrain(ctx, document, {left:x0*TILE,top:y0*TILE,right:x1*TILE,bottom:y1*TILE})
    }
    else if (gouache) drawGouacheTerrain(ctx, document, cave ? 'limestone' : 'pasture', { left: x0*TILE, top: y0*TILE, right: x1*TILE, bottom: y1*TILE })
    else drawPaperTerrain(ctx, document, { left: x0*TILE, top: y0*TILE, right: x1*TILE, bottom: y1*TILE })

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
    if (!overview && trackVisible && (!gouache && (item.kind === 'ferryPlatform' || item.kind === 'tiltElevator'))) vehicleTrack(ctx, item, y0*TILE, y1*TILE)
    else if (!overview && trackVisible && !(gouache && (item.kind === 'railPlatform' || item.kind === 'ferryPlatform' || item.kind === 'tiltElevator'))) { ctx.strokeStyle = PAPER.ink; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]); ctx.beginPath(); item.track.forEach((point, index) => index ? ctx.lineTo((point.x + .5) * TILE, (point.y + .5) * TILE) : ctx.moveTo((point.x + .5) * TILE, (point.y + .5) * TILE)); ctx.stroke(); ctx.setLineDash([]) }
    const markedShore = markedShoreBounds(item)
    if (item.kind !== 'slideZone' && (selected || overlay.activation) && markedShore) activationArea(ctx, markedShore, selected)
    const ceilingVisible = item.kind === 'lowArch' && lowArchSolidRects(item).some(column => column.right >= x0 && column.left <= x1 && column.bottom >= y0 && column.top <= y1)
    const lightVisible = !gouache && item.kind === 'fixedLamp' && paperJourneyVisible(item, { left: x0*TILE, top: y0*TILE, right: x1*TILE, bottom: y1*TILE })
    const lightBounds = !gouache && isPaperLightMaterialKind(item.kind) ? paperLightMaterialBounds(item) : null
    const materialVisible = lightBounds && lightBounds.left <= x1*TILE && lightBounds.right >= x0*TILE && lightBounds.top <= y1*TILE && lightBounds.bottom >= y0*TILE
    const themedBounds = gouache && isThemedMechanismKind(item.kind) ? themedMechanismBounds(document, item) : null
    const themedVisible = themedBounds && themedBounds.left <= x1*TILE && themedBounds.right >= x0*TILE && themedBounds.top <= y1*TILE && themedBounds.bottom >= y0*TILE
    if (ceilingVisible || lightVisible || materialVisible || themedVisible || (gouache && ['railPlatform', 'ferryPlatform', 'tiltElevator'].includes(item.kind) && trackVisible) || (item.x + item.width >= x0 && item.x <= x1 && item.y + item.height >= y0 && item.y - (item.kind === 'foldingBridge' ? item.width : 0) <= y1)) {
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
  const drawGeometryFootprint = (ghost: LevelEntity, valid: boolean | undefined) => {
    ctx.save(); ctx.globalAlpha = .65; ctx.strokeStyle = valid === false ? PAPER.danger : PAPER.moss; ctx.lineWidth = 2; ctx.setLineDash([5, 4])
    if (!gouache && (ghost.kind === 'ferryPlatform' || ghost.kind === 'tiltElevator')) vehicleTrack(ctx, ghost, y0*TILE, y1*TILE)
    if (ghost.track.length) {
      ctx.beginPath(); ghost.track.forEach((point, index) => index ? ctx.lineTo((point.x + ghost.width / 2)*TILE, (point.y + .5)*TILE) : ctx.moveTo((point.x + ghost.width / 2)*TILE, (point.y + .5)*TILE)); ctx.stroke()
      for (let index = 0; index < ghost.track.length; index++) {
        const point = ghost.track[index]
        ctx.strokeRect(point.x*TILE, point.y*TILE, ghost.width*TILE, ghost.height*TILE)
        if (index) {
          const from = ghost.track[index - 1]
          ctx.fillStyle = '#5c8b7a20'; ctx.fillRect(Math.min(point.x, from.x)*TILE, Math.min(point.y, from.y)*TILE, (ghost.width + Math.abs(point.x - from.x))*TILE, (ghost.height + Math.abs(point.y - from.y))*TILE)
        }
      }
    }
    const area = markedShoreBounds(ghost)
    if (area && ghost.kind !== 'slideZone') {
      activationArea(ctx, area, true)
      if (isMovingMarkedShore(ghost) || ghost.kind === 'ferryPlatform' || ghost.kind === 'tiltElevator') for (const point of ghost.track) {
        const atPoint = markedShoreBounds(ghost, point)!
        ctx.strokeStyle = PAPER.light; ctx.strokeRect(atPoint.x*TILE, atPoint.y*TILE, atPoint.width*TILE, atPoint.height*TILE)
      }
    }
    if (ghost.kind === 'foldingBridge') { ctx.strokeStyle = PAPER.moss; ctx.strokeRect(ghost.x*TILE, (ghost.y - ghost.width)*TILE, ghost.width*TILE, (ghost.height + ghost.width)*TILE) }
    ctx.restore()
  }
  if (overlay.move) {
    const move = overlay.move
    const ghosts = move.entities ?? document.entities.filter(item => move.ids.includes(item.id)).map(item => ({ ...item, x: item.x + move.dx, y: item.y + move.dy }))
    // A moved slope joins the entire projected selection, never its old
    // position. Keep the original document for the underlying scene and terrain.
    const previewDocument = { ...document, entities: [...document.entities.filter(item => !move.ids.includes(item.id)), ...ghosts] }
    for (const ghost of ghosts) {
      drawGeometryFootprint(ghost, move.valid)
      drawEntity(ghost, true, true, move.valid, previewDocument)
      if (move.valid !== undefined) {
        ctx.strokeStyle = move.valid ? PAPER.moss : PAPER.danger
        ctx.lineWidth = 3 / view.scale
        ctx.strokeRect(ghost.x * TILE, ghost.y * TILE, ghost.width * TILE, ghost.height * TILE)
      }
    }
  }
  if (overlay.placement) {
    const ghost = overlay.placement.entity
    ctx.save(); ctx.globalAlpha = .65
    drawGeometryFootprint(ghost, overlay.placement.valid)
    drawEntity(ghost, false, true, overlay.placement.valid)
    ctx.globalAlpha = 1; ctx.strokeStyle = overlay.placement.valid ? PAPER.moss : PAPER.danger; ctx.lineWidth = 3 / view.scale; ctx.setLineDash([6 / view.scale, 4 / view.scale]); ctx.strokeRect(ghost.x * TILE, ghost.y * TILE, ghost.width * TILE, ghost.height * TILE)
    ctx.restore()
  }
  ctx.globalAlpha = 1
  if (overlay.connection) {
    const connection = overlay.connection
    const source = document.entities.find(item => item.id === connection.sourceId)
    ctx.save()
    for (const target of document.entities.filter(item => connection.targetIds.includes(item.id))) {
      const chosen = target.id === connection.targetId
      const colour = chosen && connection.valid === false ? PAPER.danger : PAPER.moss
      const x = target.x * TILE - 3 / view.scale, y = target.y * TILE - 3 / view.scale
      const w = target.width * TILE + 6 / view.scale, h = target.height * TILE + 6 / view.scale
      // Paper halo and dashes remain legible against cave, snow and lava art.
      ctx.setLineDash([]); ctx.lineWidth = 6 / view.scale; ctx.strokeStyle = PAPER.paper; ctx.strokeRect(x, y, w, h)
      ctx.setLineDash(chosen ? [] : [6 / view.scale, 4 / view.scale]); ctx.lineWidth = 2 / view.scale; ctx.strokeStyle = colour; ctx.strokeRect(x, y, w, h)
      if (chosen && source) {
        const fromX = (source.x + source.width / 2) * TILE, fromY = (source.y + source.height / 2) * TILE
        const toX = (target.x + target.width / 2) * TILE, toY = (target.y + target.height / 2) * TILE
        ctx.setLineDash([6 / view.scale, 4 / view.scale]); ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.bezierCurveTo(fromX, fromY - 50, toX, toY - 50, toX, toY)
        ctx.strokeStyle = PAPER.paper; ctx.lineWidth = 5 / view.scale; ctx.stroke()
        ctx.strokeStyle = colour; ctx.lineWidth = 2 / view.scale; ctx.stroke()
        ctx.setLineDash([]); ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(toX, toY, 4 / view.scale, 0, Math.PI * 2); ctx.fill()
      }
    }
    ctx.restore()
  }
  if (overlay.activationPlacement) activationArea(ctx, overlay.activationPlacement, true)
  if (overlay.hover) { ctx.strokeStyle = PAPER.ink; ctx.lineWidth = 1 / view.scale; ctx.strokeRect(overlay.hover.x * TILE, overlay.hover.y * TILE, TILE, TILE) }
  ctx.restore(); ctx.strokeStyle = '#223c424d'; ctx.lineWidth = 1 / view.scale; ctx.strokeRect(0, 0, mapW, mapH); ctx.restore()
}
