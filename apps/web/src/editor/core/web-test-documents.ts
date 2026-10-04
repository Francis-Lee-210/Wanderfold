import { createLevelV2 } from '@journalocracy/contracts'
import type { DecorationKind, GridPoint, GridRect, LevelDocumentV2 } from '@journalocracy/contracts'
import type { EditorModel } from './editor-model'
import { rectangleCells } from './grid'

/** Preserve the shared starter geometry while choosing an available Web theme. */
export function webLevelV2(title?: string): LevelDocumentV2 {
  return { ...createLevelV2(title), assetPackId: 'glowworm-gouache-v1', themeId: 'glowworm-outdoor' }
}
/** Existing decorative cells remain data; Web cannot paint new decorations. */
export function importLegacyPaint(editor: EditorModel, points: readonly GridPoint[], brush: { layer: 'back' | 'front'; value: DecorationKind }) {
  const document = editor.getSnapshot().document
  const cells = [...document.decorations[brush.layer]]
  for (const point of points) cells[point.y * document.dimensions.width + point.x] = brush.value
  editor.replace({ ...document, decorations: { ...document.decorations, [brush.layer]: cells } })
}
export function importLegacyRectangle(editor: EditorModel, rectangle: GridRect, brush: { layer: 'back' | 'front'; value: DecorationKind }) {
  importLegacyPaint(editor, rectangleCells(rectangle), brush)
}
