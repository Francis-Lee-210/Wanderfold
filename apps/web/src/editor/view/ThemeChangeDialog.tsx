import { useState } from 'react'
import { COMPONENTS, LEVEL_THEMES, maxV2Dimension } from '@journalocracy/contracts'
import type { ThemeProfile } from '../authoring-policy'
import { packLabel } from '../authoring-policy'
import type { EditorModel, ThemeChangePreview } from '../core/editor-model'
import type { ResizeTarget } from '../core/resize-analysis'
import { useModalDialog } from '../../dialog/use-modal-dialog'

export function ThemeChangeDialog({ model, profile, revision, onApply, onCancel }: { model: EditorModel; profile: ThemeProfile; revision: number; onApply: (preview: ThemeChangePreview) => void; onCancel: () => void }) {
  const [initial] = useState(() => model.previewThemeChange(profile))
  const [target, setTarget] = useState(() => ({ originX: String(initial.resize.originX), originY: String(initial.resize.originY), width: String(initial.resize.width), height: String(initial.resize.height) }))
  const [preview, setPreview] = useState<ThemeChangePreview | null>(initial)
  const [error, setError] = useState('')
  const dialog = useModalDialog(onCancel)
  const stale = preview?.sourceRevision !== revision
  function update(next = target) {
    setTarget(next)
    try {
      const value = Object.fromEntries(Object.entries(next).map(([key, item]) => [key, item.trim() ? Number(item) : NaN])) as unknown as ResizeTarget
      setPreview(model.previewThemeChange(profile, value)); setError('')
    } catch (failure) { setPreview(null); setError(failure instanceof Error ? failure.message : 'Choose a valid boundary.') }
  }
  const retained = new Map<string, number>()
  for (const entity of preview?.retainedComponents ?? []) retained.set(COMPONENTS[entity.kind].label, (retained.get(COMPONENTS[entity.kind].label) ?? 0) + 1)
  return <div className="decision-backdrop"><section className="theme-conversion" role="dialog" aria-modal="true" aria-labelledby="theme-conversion-title" {...dialog}>
    <p className="eyebrow">REVIEW THIS EDIT</p><h2 id="theme-conversion-title">Change theme?</h2>
    <p>{packLabel(profile.assetPackId)}{profile.themeId ? ` · ${LEVEL_THEMES[profile.themeId].label.split(' · ')[1]}` : ''}. Existing components outside its palette keep their behaviour and remain editable.</p>
    <div className="field-pair">{(['originX', 'originY', 'width', 'height'] as const).map(key => <label className="field" key={key}><span>{key === 'originX' ? 'Conversion left' : key === 'originY' ? 'Conversion top' : key === 'width' ? 'Conversion columns' : 'Conversion rows'}</span><input type="number" step={1} value={target[key]} disabled={key === 'width' && !!profile.alpineBackground} min={key === 'width' ? 16 : key === 'height' ? 12 : undefined} max={key === 'height' ? profile.alpineBackground ? 512 : maxV2Dimension(Number(target.width), 'height') : undefined} onChange={event => update({ ...target, [key]: event.target.value })} /></label>)}</div>
    {profile.alpineBackground && <p className="micro-copy">The decorative mountain background extends with the map: 32 columns, 12–512 rows. Platforms and collision stay under your control.</p>}
    {error && <p role="alert">{error}</p>}
    {preview && <div aria-label="Theme conversion analysis">
      <p>{preview.retainedComponents.length} existing components outside the new palette will be retained.</p>
      {!!retained.size && <ul>{[...retained].map(([label, count]) => <li key={label}>{label}: {count}</li>)}</ul>}
      {!!preview.retainedDecorationCells && <p>{preview.retainedDecorationCells} existing decoration cells remain in the map data and display only on Mobile.</p>}
      <ul><li>Terrain cells removed: {preview.resize.cropped.terrain}</li><li>Rear decoration cells removed: {preview.resize.cropped.back}</li><li>Front decoration cells removed: {preview.resize.cropped.front}</li></ul>
      {preview.resize.blockerCount > 0 && <><p>Conversion blocked by {preview.resize.blockerCount} structural footprints. Adjust the boundary or keep the map and move these components first.</p><ul>{preview.resize.blockers.map((blocker, index) => <li key={`${blocker.entityId}-${index}`}>{blocker.label} at ({blocker.location.x}, {blocker.location.y}): {blocker.reason}.</li>)}</ul></>}
    </div>}
    {preview && stale && <p role="status">The map changed since this preview. Refresh it before applying.</p>}
    <div className="theme-conversion-actions"><button onClick={onCancel}>Keep map</button>{stale && <button onClick={() => update()}>Refresh preview</button>}<button className="primary-button" disabled={!preview || stale || preview.resize.blockerCount > 0} onClick={() => { if (preview) onApply(preview) }}>Apply theme change</button></div>
    <p className="micro-copy">This is one undoable edit. Apply confirms the painted-cell removals listed above.</p>
  </section></div>
}
