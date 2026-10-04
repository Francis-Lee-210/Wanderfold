import { drawUnavailableAppearance, drawUnavailableEntity, hasThemeArtwork } from '../../art/unavailable-art'
import { roundEntity, roundSprite, roundTerrain } from '../../art/round-door-pack'
import { alpineEntity, alpineSprite, drawAlpineTerrain } from '../../art/alpine-pack'
import { gouacheEntity, gouacheSprite } from '../../art/gouache-pack'
import { drawGouacheTerrain } from '../../art/gouache-terrain'
import { drawThemedMechanism, isThemedMechanismKind, themedMechanismBounds } from '../../art/themed-mechanisms'
import type { GridPoint, GridRect, LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import { isMovingMarkedShore, markedShoreBounds } from '@journalocracy/contracts'
import { TILE, OVERVIEW_ZOOM } from './viewport'
import { drawNeutralEntity, drawNeutralTerrain, mapOverview } from './map-overview'
import { drawAlpineModules } from '../../art/alpine-modules'
import { isCaveScene } from '../../art/cave-scene'
import { lowArchSolidRects } from '../core/spike-attachment'
import type { SurfaceSize, Viewport } from './viewport'

export const MAP_COLOURS = { ink: '#223c42', surface: '#f0e6d2', mist: '#b9cdcb', moss: '#5c8b7a', light: '#eab85f', danger: '#aa5250' }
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
function activationArea(ctx: CanvasRenderingContext2D, area: GridRect, selected: boolean) {
  const x = area.x * TILE, y = area.y * TILE, width = area.width * TILE, height = area.height * TILE
  ctx.save(); ctx.fillStyle = selected ? '#eab85f35' : '#eab85f16'; ctx.fillRect(x, y, width, height)
  ctx.strokeStyle = selected ? MAP_COLOURS.light : '#9b763da6'; ctx.lineWidth = selected ? 2.5 : 1.5
  ctx.setLineDash(selected ? [6, 4] : [3, 5]); ctx.strokeRect(x, y, width, height); ctx.setLineDash([])
  for (const [dx, dy, sx, sy] of [[0, 0, 1, 1], [width, 0, -1, 1], [0, height, 1, -1], [width, height, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(x + dx + sx * 9, y + dy); ctx.lineTo(x + dx, y + dy); ctx.lineTo(x + dx, y + dy + sy * 9); ctx.stroke()
  }
  ctx.restore()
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
  ctx.save(); ctx.strokeStyle = valid === false ? MAP_COLOURS.danger : valid === true ? MAP_COLOURS.moss : selected ? MAP_COLOURS.light : MAP_COLOURS.ink; ctx.lineWidth = valid !== undefined ? 3 : selected ? 2 : 1
  ctx.beginPath(); ctx.moveTo(left, 0); ctx.lineTo(left, columns[0].bottom * TILE)
  for (const [index, column] of columns.entries()) {
    ctx.lineTo(column.right * TILE, column.bottom * TILE)
    const next = columns[index + 1]
    if (next) ctx.lineTo(column.right * TILE, next.bottom * TILE)
  }
  ctx.lineTo(right, 0); ctx.closePath(); ctx.stroke(); ctx.restore()
}
export function renderMap(ctx: CanvasRenderingContext2D, size: SurfaceSize, view: Viewport, document: LevelDocumentV2, overlay: RenderOverlay) {
  ctx.clearRect(0, 0, size.width, size.height)
  ctx.fillStyle = '#d8d6c9'; ctx.fillRect(0, 0, size.width, size.height)
  ctx.save(); ctx.translate(view.x, view.y); ctx.scale(view.scale, view.scale)
  const { width, height } = document.dimensions
  const round = document.assetPackId === 'round-door-gouache-v1'
  const alpine = document.assetPackId === 'alpine-gouache-v1'
  const gouache = round || alpine || document.assetPackId === 'glowworm-gouache-v1'
  if (!gouache && document.assetPackId !== 'pixel-ruins-v1') { ctx.restore(); drawUnavailableAppearance(ctx, size); return }
  const cave = isCaveScene(document)
  const mapW = width * TILE; const mapH = height * TILE
  ctx.fillStyle = MAP_COLOURS.surface; ctx.fillRect(0, 0, mapW, mapH)
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, mapW, mapH); ctx.clip()
  const x0 = Math.max(0, Math.floor(-view.x / view.scale / TILE)); const x1 = Math.min(width, Math.ceil((size.width - view.x) / view.scale / TILE))
  const y0 = Math.max(0, Math.floor(-view.y / view.scale / TILE)); const y1 = Math.min(height, Math.ceil((size.height - view.y) / view.scale / TILE))
  const overview = view.scale < OVERVIEW_ZOOM ? mapOverview(document, false, false) : null
  // High-detail backgrounds visit visible repeats only. Low zoom uses one
  // cached structural overview instead of thousands of tiny sprite draws.
  if (overview) {
    if (document.alpineBackground) drawAlpineModules(ctx, document, {top:y0*TILE,bottom:y1*TILE})
    ctx.imageSmoothingEnabled = false; ctx.drawImage(overview, 0, 0, mapW, mapH)
  }
  else {
    ctx.fillStyle = gouache ? '#AC9DC5' : MAP_COLOURS.surface; ctx.fillRect(0, 0, mapW, mapH)
    if (round) { ctx.fillStyle = document.themeId === 'round-door-pastoral' ? '#8ba9ab' : '#6b6477'; ctx.fillRect(0,0,mapW,mapH); roundSprite(ctx,document.themeId === 'round-door-pastoral'?'village-day':'cinder-distance',0,0,mapW,mapH) }
    else if (alpine) {
      if (document.alpineBackground) drawAlpineModules(ctx, document, {top:y0*TILE,bottom:y1*TILE})
      else { const repeat = mapW * 2/3; for (let y = Math.floor(y0*TILE / repeat)*repeat; y < y1*TILE; y += repeat) alpineSprite(ctx, document.themeId === 'alpine-rain' ? 'rain-background' : 'snow-background', 0, y, mapW, repeat) }
    }
    else if (gouache) gouacheSprite(ctx, cave ? 'cave-background' : 'pasture-background', 0, 0, mapW, mapH)

  }
  const drawEntity = (item: LevelEntity, selected: boolean, preview = false, valid?: boolean, previewDocument = document) => {
    if (!gouache) {
      drawNeutralEntity(ctx, item, TILE)
    } else if (!hasThemeArtwork(document, item)) {
      drawUnavailableEntity(ctx, item, 'Mobile-only component')
    } else if (isThemedMechanismKind(item.kind)) {
      drawThemedMechanism(ctx, previewDocument, item, {
        view: { left: x0*TILE, top: y0*TILE, right: x1*TILE, bottom: y1*TILE },
        outline: valid === false ? MAP_COLOURS.danger : valid === true ? MAP_COLOURS.moss : undefined,
      })
    } else if (item.kind === 'lowArch') {
      hangingRock(ctx, item, selected, (x, y, w, h) => round
        ? roundSprite(ctx, document.themeId === 'round-door-pastoral' ? 'grass-fill' : 'ash-fill', x, y, w, h)
        : alpine ? alpineSprite(ctx, 'rock-fill', x, y, w, h) : gouacheSprite(ctx, 'cave-fill', x, y, w, h), valid)
    } else if (item.kind === 'slope') {
      // Placed slopes already belong to the continuous terrain pass. A ghost
      // needs its own slope-only pass so it keeps the same fill and surface.
      if (preview && round) roundTerrain(ctx,{...document,terrain:Array(document.terrain.length).fill('empty'),entities:[item]},{left:item.x*TILE,top:item.y*TILE,right:(item.x+item.width)*TILE,bottom:(item.y+item.height)*TILE})
      else if (preview && alpine) drawAlpineTerrain(ctx, { ...document, terrain: Array(document.terrain.length).fill('empty'), entities: [item] }, { left: item.x*TILE, top: item.y*TILE, right:(item.x+item.width)*TILE, bottom:(item.y+item.height)*TILE })
      else if (preview) drawGouacheTerrain(ctx, { ...document, terrain: Array(document.terrain.length).fill('empty'), entities: [item] }, cave ? 'limestone' : 'pasture', {
        left: item.x * TILE, top: item.y * TILE, right: (item.x + item.width) * TILE, bottom: (item.y + item.height) * TILE,
      })
    } else if (!gouache || !(round ? roundEntity(ctx,item) : alpine ? alpineEntity(ctx, item, undefined, undefined, document.themeId === 'alpine-rain') : gouacheEntity(ctx, item))) {
      drawUnavailableEntity(ctx, item)
    }
    if (selected) { ctx.strokeStyle = '#e4c58c'; ctx.lineWidth = 2; ctx.strokeRect(item.x * TILE - 2, item.y * TILE - 2, item.width * TILE + 4, item.height * TILE + 4) }
  }
  if (!overview) {
    if (round) { roundTerrain(ctx,document,{left:x0*TILE,top:y0*TILE,right:x1*TILE,bottom:y1*TILE}) }
    else if (alpine) {
      drawAlpineTerrain(ctx, document, {left:x0*TILE,top:y0*TILE,right:x1*TILE,bottom:y1*TILE})
    }
    else if (gouache) drawGouacheTerrain(ctx, document, cave ? 'limestone' : 'pasture', { left: x0*TILE, top: y0*TILE, right: x1*TILE, bottom: y1*TILE })
    else drawNeutralTerrain(ctx, document, TILE, { x: x0, y: y0, width: x1 - x0, height: y1 - y0 })
  }

  if (overlay.grid && view.scale >= .3) {
    ctx.beginPath(); ctx.strokeStyle = '#223c4217'; ctx.lineWidth = 1 / view.scale
    for (let x = x0; x <= x1; x++) { ctx.moveTo(x * TILE, y0 * TILE); ctx.lineTo(x * TILE, y1 * TILE) }
    for (let y = y0; y <= y1; y++) { ctx.moveTo(x0 * TILE, y * TILE); ctx.lineTo(x1 * TILE, y * TILE) } ctx.stroke()
  }
  // Historical decoration arrays remain in the document but have no Web artwork.
  for (const item of document.entities) {
    const selected = overlay.selectedIds.includes(item.id)
    const trackVisible = item.track.length && Math.min(...item.track.map(p => p.x)) <= x1 && Math.max(...item.track.map(p => p.x)) + item.width >= x0 && Math.min(...item.track.map(p => p.y)) <= y1 && Math.max(...item.track.map(p => p.y)) + item.height >= y0
    if (!overview && trackVisible && !(gouache && (item.kind === 'railPlatform' || item.kind === 'ferryPlatform' || item.kind === 'tiltElevator'))) { ctx.strokeStyle = MAP_COLOURS.ink; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]); ctx.beginPath(); item.track.forEach((point, index) => index ? ctx.lineTo((point.x + .5) * TILE, (point.y + .5) * TILE) : ctx.moveTo((point.x + .5) * TILE, (point.y + .5) * TILE)); ctx.stroke(); ctx.setLineDash([]) }
    const markedShore = markedShoreBounds(item)
    if (item.kind !== 'slideZone' && (selected || overlay.activation) && markedShore) activationArea(ctx, markedShore, selected)
    const ceilingVisible = item.kind === 'lowArch' && lowArchSolidRects(item).some(column => column.right >= x0 && column.left <= x1 && column.bottom >= y0 && column.top <= y1)
    const themedBounds = gouache && isThemedMechanismKind(item.kind) ? themedMechanismBounds(document, item) : null
    const themedVisible = themedBounds && themedBounds.left <= x1*TILE && themedBounds.right >= x0*TILE && themedBounds.top <= y1*TILE && themedBounds.bottom >= y0*TILE
    if (ceilingVisible || themedVisible || (gouache && ['railPlatform', 'ferryPlatform', 'tiltElevator'].includes(item.kind) && trackVisible) || (item.x + item.width >= x0 && item.x <= x1 && item.y + item.height >= y0 && item.y - (item.kind === 'foldingBridge' ? item.width : 0) <= y1)) {
      if (!overview) drawEntity(item, selected)
      else if (selected) { ctx.strokeStyle = MAP_COLOURS.light; ctx.lineWidth = 2 / view.scale; ctx.strokeRect(item.x*TILE, item.y*TILE, item.width*TILE, item.height*TILE) }
    }
  }
  if (overlay.links) {
    const byId = new Map(document.entities.map(item => [item.id, item]))
    ctx.strokeStyle = MAP_COLOURS.danger; ctx.fillStyle = MAP_COLOURS.danger; ctx.lineWidth = 1.5
    for (const link of document.links) {
      const from = byId.get(link.from)!; const to = byId.get(link.to)!
      const a = [(from.x + from.width / 2) * TILE, (from.y + from.height / 2) * TILE]; const b = [(to.x + to.width / 2) * TILE, (to.y + to.height / 2) * TILE]
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.bezierCurveTo(a[0], a[1] - 50, b[0], b[1] - 50, b[0], b[1]); ctx.stroke(); ctx.beginPath(); ctx.arc(b[0], b[1], 3, 0, Math.PI * 2); ctx.fill()
    }
  }
  ctx.globalAlpha = .4; ctx.fillStyle = MAP_COLOURS.light
  for (const point of overlay.points ?? []) ctx.fillRect(point.x * TILE, point.y * TILE, TILE, TILE)
  if (overlay.region) { const area = overlay.region; ctx.fillRect(area.x * TILE, area.y * TILE, area.width * TILE, area.height * TILE) }
  const drawGeometryFootprint = (ghost: LevelEntity, valid: boolean | undefined) => {
    ctx.save(); ctx.globalAlpha = .65; ctx.strokeStyle = valid === false ? MAP_COLOURS.danger : MAP_COLOURS.moss; ctx.lineWidth = 2; ctx.setLineDash([5, 4])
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
        ctx.strokeStyle = MAP_COLOURS.light; ctx.strokeRect(atPoint.x*TILE, atPoint.y*TILE, atPoint.width*TILE, atPoint.height*TILE)
      }
    }
    if (ghost.kind === 'foldingBridge') { ctx.strokeStyle = MAP_COLOURS.moss; ctx.strokeRect(ghost.x*TILE, (ghost.y - ghost.width)*TILE, ghost.width*TILE, (ghost.height + ghost.width)*TILE) }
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
        ctx.strokeStyle = move.valid ? MAP_COLOURS.moss : MAP_COLOURS.danger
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
    ctx.globalAlpha = 1; ctx.strokeStyle = overlay.placement.valid ? MAP_COLOURS.moss : MAP_COLOURS.danger; ctx.lineWidth = 3 / view.scale; ctx.setLineDash([6 / view.scale, 4 / view.scale]); ctx.strokeRect(ghost.x * TILE, ghost.y * TILE, ghost.width * TILE, ghost.height * TILE)
    ctx.restore()
  }
  ctx.globalAlpha = 1
  if (overlay.connection) {
    const connection = overlay.connection
    const source = document.entities.find(item => item.id === connection.sourceId)
    ctx.save()
    for (const target of document.entities.filter(item => connection.targetIds.includes(item.id))) {
      const chosen = target.id === connection.targetId
      const colour = chosen && connection.valid === false ? MAP_COLOURS.danger : MAP_COLOURS.moss
      const x = target.x * TILE - 3 / view.scale, y = target.y * TILE - 3 / view.scale
      const w = target.width * TILE + 6 / view.scale, h = target.height * TILE + 6 / view.scale
      // Selection halo and dashes remain legible against cave, snow and lava art.
      ctx.setLineDash([]); ctx.lineWidth = 6 / view.scale; ctx.strokeStyle = MAP_COLOURS.surface; ctx.strokeRect(x, y, w, h)
      ctx.setLineDash(chosen ? [] : [6 / view.scale, 4 / view.scale]); ctx.lineWidth = 2 / view.scale; ctx.strokeStyle = colour; ctx.strokeRect(x, y, w, h)
      if (chosen && source) {
        const fromX = (source.x + source.width / 2) * TILE, fromY = (source.y + source.height / 2) * TILE
        const toX = (target.x + target.width / 2) * TILE, toY = (target.y + target.height / 2) * TILE
        ctx.setLineDash([6 / view.scale, 4 / view.scale]); ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.bezierCurveTo(fromX, fromY - 50, toX, toY - 50, toX, toY)
        ctx.strokeStyle = MAP_COLOURS.surface; ctx.lineWidth = 5 / view.scale; ctx.stroke()
        ctx.strokeStyle = colour; ctx.lineWidth = 2 / view.scale; ctx.stroke()
        ctx.setLineDash([]); ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(toX, toY, 4 / view.scale, 0, Math.PI * 2); ctx.fill()
      }
    }
    ctx.restore()
  }
  if (overlay.activationPlacement) activationArea(ctx, overlay.activationPlacement, true)
  if (overlay.hover) { ctx.strokeStyle = MAP_COLOURS.ink; ctx.lineWidth = 1 / view.scale; ctx.strokeRect(overlay.hover.x * TILE, overlay.hover.y * TILE, TILE, TILE) }
  ctx.restore(); ctx.strokeStyle = '#223c424d'; ctx.lineWidth = 1 / view.scale; ctx.strokeRect(0, 0, mapW, mapH); ctx.restore()
}
