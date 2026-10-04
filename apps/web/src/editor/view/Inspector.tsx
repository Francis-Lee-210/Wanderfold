import { PaperSelect } from '../../ui/PaperSelect'
import { useId, useState } from 'react'
import { isMovingMarkedShore, isWindFieldControl } from '@journalocracy/contracts'
import { CHANNELS, COMPONENTS, V2_LIMITS, maxV2Dimension } from '@journalocracy/contracts'
import type { ChannelSource, LevelDocumentV2, LevelEntity, ParameterDefinition } from '@journalocracy/contracts'
import type { EditorModel, EditorSnapshot } from '../core/editor-model'
import type { ResizeAnalysis } from '../core/resize-analysis'
import { MaterialIcon } from './material-icons'
import './inspector-icons.css'
import type { ValidationIssue } from '@journalocracy/contracts'
import { HelpButton } from '../../learn/HelpButton'
import { componentDirectionGuidance } from '../authoring-guidance'
import { topicForComponent } from '../../learn/topics'

type Run = (action: () => unknown) => void
function sensorSources(item: LevelEntity): readonly ChannelSource[] {
  if (item.kind !== 'windField') return COMPONENTS[item.kind].sources
  return item.definitionVersion === 1 ? ['tiltY', 'audioLevel'] : [item.parameters.axis === 'vertical' ? 'tiltY' : 'tiltX', 'audioLevel']
}
interface ResizeControls {
  originX: string; originY: string; width: string; height: string; margin: string; space: string; boundaryEditing: boolean; revision: number; preview: (ResizeAnalysis & { sourceRevision: number }) | null; error: string
  onWidth: (value: string) => void; onHeight: (value: string) => void
  onOriginX: (value: string) => void; onOriginY: (value: string) => void; onMargin: (value: string) => void; onSpace: (value: string) => void
  onFit: () => void; onAddSpace: (side: 'left' | 'right' | 'top' | 'bottom') => void; onBoundary: () => void
  onPreview: () => void; onCancel: () => void; onApply: () => void; onFocus: (id: string) => void
}
function DraftNumberField({ label, value, min, max, onChange, rangeMessage, disabled }: { label: string; value: string; min: number; max: number; disabled?: boolean; onChange: (value: string) => void; rangeMessage?: string }) {
  const id = useId()
  const number = value.trim() ? Number(value) : NaN
  const invalid = !Number.isSafeInteger(number) || number < min || number > max
  return <label className="field" htmlFor={id}><span>{label}</span><input id={id} aria-label={label} type="number" required min={min} max={max} step={1} value={value} disabled={disabled} aria-invalid={invalid || undefined} aria-describedby={invalid ? `${id}-error` : undefined} onChange={event => onChange(event.currentTarget.value)} />
    {invalid && <small id={`${id}-error`} className="field-error" role="alert">{rangeMessage ?? `Enter a whole number from ${min} to ${max}.`}</small>}
  </label>
}
function ResizePanel({ document, resize, onHelp }: { document: LevelDocumentV2; resize: ResizeControls; onHelp: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const preview = resize.preview
  const stale = !!preview && preview.sourceRevision !== resize.revision
  return <details className="inspector-section resize-panel" open={expanded}><summary onClick={event => { event.preventDefault(); setExpanded(previous => !previous) }}>Map size <span>{document.dimensions.width} × {document.dimensions.height}</span></summary><div className="guide-heading"><h3>Map boundaries</h3><HelpButton topic="map-size" onOpen={onHelp} /></div>
    <p className="micro-copy">Drag the map border, then Apply or Cancel on the canvas.</p><button aria-pressed={resize.boundaryEditing} onClick={resize.onBoundary}>Adjust map size</button><details className="resize-advanced"><summary>Advanced</summary><div className="field-pair"><DraftNumberField label="Boundary left" value={resize.originX} min={Number.MIN_SAFE_INTEGER} max={Number.MAX_SAFE_INTEGER - (Number(resize.width) || 0)} onChange={resize.onOriginX} rangeMessage="Enter a safe whole-number grid coordinate." /><DraftNumberField label="Boundary top" value={resize.originY} min={Number.MIN_SAFE_INTEGER} max={Number.MAX_SAFE_INTEGER - (Number(resize.height) || 0)} onChange={resize.onOriginY} rangeMessage="Enter a safe whole-number grid coordinate." /></div>
    <div className="field-pair"><DraftNumberField label="Map columns" value={resize.width} disabled={!!document.alpineBackground} min={document.alpineBackground ? 32 : V2_LIMITS.minWidth} max={document.alpineBackground ? 32 : maxV2Dimension(Number(resize.height), 'width')} onChange={resize.onWidth} /><DraftNumberField label="Map rows" value={resize.height} min={V2_LIMITS.minHeight} max={document.alpineBackground ? 512 : maxV2Dimension(Number(resize.width), 'height')} onChange={resize.onHeight} /></div>
    {document.alpineBackground && <p className="micro-copy">Extending mountain background · fixed 32 columns, 12–512 rows. Add space above or below. Collision comes from your terrain and components.</p>}
    <p className="micro-copy">Current map: {document.dimensions.width} × {document.dimensions.height}. 32 logical pixels per tile. Left and top use the current map grid; negative values add space before the map. Applying moves the chosen top-left to (0, 0). Up to 16,384 total cells.</p>
    <p className="micro-copy">Drag an edge or corner handle, or focus it and use arrow keys. Changes stay in preview until Apply. Pan and zoom to inspect the proposed boundary.</p>
    <div className="field-pair"><DraftNumberField label="Fit margin" value={resize.margin} min={0} max={V2_LIMITS.cells} onChange={resize.onMargin} /><button onClick={resize.onFit}>Fit to content</button></div>
    <DraftNumberField label="Add space cells" value={resize.space} min={1} max={V2_LIMITS.cells} onChange={resize.onSpace} />
    <div className="resize-actions" aria-label="Add map space">{(['left', 'right', 'top', 'bottom'] as const).map(side => <button key={side} disabled={!!document.alpineBackground && (side === 'left' || side === 'right')} onClick={() => resize.onAddSpace(side)}>Add {side}</button>)}</div>
    <div className="resize-actions"><button onClick={resize.onPreview}>Preview size</button><button onClick={resize.onCancel}>Cancel resize</button><button className="primary-button" disabled={!preview || (preview.blockers.length > 0 && !stale)} onClick={resize.onApply}>Apply resize</button></div></details>
    {resize.error && <p className="resize-error" role="alert">{resize.error}</p>}
    {stale && <p className="micro-copy">The map changed since this preview. Preview again or use Apply to refresh the analysis.</p>}
    {preview && <div className="resize-analysis" aria-label="Resize analysis"><p>Proposed boundary: ({preview.originX}, {preview.originY}) to ({preview.originX + preview.width}, {preview.originY + preview.height}) · {preview.width} × {preview.height} cells.</p>
      {preview.canonicalBytes !== null && <p className="micro-copy">Document size after Apply: {(preview.canonicalBytes / 1024).toFixed(1)} / 512 KiB.</p>}
      <p>Minimum span from this origin: {preview.minimumWidth} × {preview.minimumHeight} cells.</p>
      <p className="micro-copy">A left/top blocker requires moving that boundary. This span excludes painted cells and does not guarantee playability. Fit to content also preserves paint and complete movement/folding areas.</p>
      <ul className="resize-counts"><li>Terrain cells removed: {preview.cropped.terrain}</li><li>Rear decoration cells removed: {preview.cropped.back}</li><li>Front decoration cells removed: {preview.cropped.front}</li></ul>
      {preview.blockers.length ? <><p>Resize blocked by {preview.blockerCount} structural footprint{preview.blockerCount === 1 ? '' : 's'}:</p><ul className="resize-blockers">{preview.blockers.map((blocker, index) => <li key={`${blocker.entityId}-${index}`}><span>{blocker.label} at ({blocker.location.x}, {blocker.location.y}): {blocker.reason}.</span><button onClick={() => resize.onFocus(blocker.entityId)}>Select {blocker.label}</button></li>)}</ul>{preview.blockerCount > preview.blockers.length && <p className="micro-copy">Showing the first {preview.blockers.length} blockers. All {preview.blockerCount} must fit before Apply.</p>}</> : <p className="micro-copy">No structural blockers. {Object.values(preview.cropped).some(count => count > 0) ? 'Apply requires confirmation for painted cells.' : 'Apply needs no content-loss confirmation.'}</p>}
    </div>}
  </details>
}

function issueEntityIds(issue: ValidationIssue, document: LevelDocumentV2): string[] {
  const entity = /^\$\.entities\[(\d+)\]/.exec(issue.path)
  if (entity) {
    const item = document.entities[Number(entity[1])]
    return item ? [item.id] : []
  }
  const link = /^\$\.links\[(\d+)\]/.exec(issue.path)
  if (link) {
    const item = document.links[Number(link[1])]
    return item ? [item.from, item.to] : []
  }
  if (issue.path === '$.entities' && ['SPAWN_COUNT', 'GOAL_COUNT'].includes(issue.code)) {
    const kind = issue.code === 'SPAWN_COUNT' ? 'playerSpawn' : 'goal'
    return document.entities.filter(item => item.kind === kind).slice(1).map(item => item.id)
  }
  return []
}

function AuthoringChecks({ issues, document, model, onFocusTitle }: { issues: readonly ValidationIssue[]; document: LevelDocumentV2; model: EditorModel; onFocusTitle: () => void }) {
  const visible = issues.slice(0, 3)
  const remaining = issues.slice(3)
  function renderIssue(issue: ValidationIssue, index: number) {
    const ids = issueEntityIds(issue, document)
    const target = ids.map(id => document.entities.find(item => item.id === id)).filter((item): item is LevelEntity => !!item)
    const message = `${issue.path}: ${issue.message}`
    return <li key={`${issue.path}-${issue.code}-${index}`}>
      {target.length ? <button type="button" title={message} onClick={() => { model.select(ids); globalThis.document.querySelector<HTMLElement>('.map-canvas')?.focus({ preventScroll: true }) }}>
        <span>{issue.message}</span><small>Select {target.map(item => COMPONENTS[item.kind].label).join(' and ')}</small>
      </button> : issue.path === '$.title' && issue.code === 'TITLE' ? <button type="button" title={message} onClick={onFocusTitle}>
        <span>{issue.message}</span><small>Edit level title</small>
      </button> : <span title={issue.path}>{issue.message}</span>}
    </li>
  }
  return <section className="inspector-section authoring-checks" aria-label="Authoring checks">
    <h3>Authoring checks <span className={`authoring-check-status${issues.length ? ' has-issues' : ' is-ready'}`}>{issues.length ? `${issues.length} to resolve` : <><span className="authoring-check-mark" aria-hidden="true">✓</span> Ready</>}</span></h3>
    {issues.length ? <>
      <ul className="issue-list">{visible.map(renderIssue)}</ul>
      {!!remaining.length && <details className="remaining-issues"><summary>Show {remaining.length} more</summary><ul className="issue-list">{remaining.map((issue, index) => renderIssue(issue, index + 3))}</ul></details>}
    </> : <p className="micro-copy">Start, exit and layout checks pass.</p>}
    <p className="micro-copy">Play through this stage to check each jump and mechanism.</p>
  </section>
}
export function NumberField({ label, value, min, max, unit, commit }: { label: string; value: number; min: number; max: number; unit?: string; commit: (value: number) => void }) {
  const id = useId()
  const [pending, setPending] = useState({ source: value, text: String(value) })
  const text = pending.source === value ? pending.text : String(value)
  const number = text.trim() ? Number(text) : NaN
  const invalid = !Number.isInteger(number) || number < min || number > max
  function finish(input: HTMLInputElement) {
    const next = input.value.trim() ? Number(input.value) : NaN
    if (Number.isInteger(next) && next >= min && next <= max && next !== value) commit(next)
  }
  return <label className="field" htmlFor={id}><span>{label}{unit && <small> {unit}</small>}</span>
    <input id={id} aria-label={label} type="number" required min={min} max={max} step={1} value={text} aria-invalid={invalid || undefined} aria-describedby={invalid ? `${id}-error` : undefined} onChange={event => setPending({ source: value, text: event.currentTarget.value })} onBlur={event => finish(event.currentTarget)} onKeyDown={event => {
      if (event.key === 'Enter') event.currentTarget.blur()
      if (event.key === 'Escape') { setPending({ source: value, text: String(value) }); event.currentTarget.value = String(value); event.currentTarget.blur() }
    }} />
    {invalid && <small id={`${id}-error`} className="field-error" role="alert">Enter a whole number from {min} to {max}{unit ? ` ${unit}` : ''}.</small>}
  </label>
}
function ParameterField({ definition, value, commit }: { definition: ParameterDefinition; value: number | boolean | string; commit: (value: number | boolean | string) => void }) {
  if (definition.type === 'integer') return <NumberField label={definition.label} value={value as number} min={definition.min} max={definition.max} unit={definition.unit} commit={commit} />
  if (definition.type === 'boolean') return <label className="check-field"><input type="checkbox" checked={value as boolean} onChange={event => commit(event.target.checked)} />{definition.label}</label>
  return <label className="field"><span>{definition.label}</span><PaperSelect aria-label={definition.label} value={value as string} onChange={event => commit(event.target.value)}>{definition.values.map(item => <option key={item}>{item}</option>)}</PaperSelect></label>
}
function Connections({ item, document, model, run }: { item: LevelEntity; document: LevelDocumentV2; model: EditorModel; run: Run }) {
  const definition = COMPONENTS[item.kind]
  if (!Object.keys(definition.inputs).length && !Object.keys(definition.outputs).length) return null
  return <section className="inspector-section"><h3>Signal connections</h3>
    {Object.entries(definition.inputs).map(([input, type]) => {
      const link = document.links.find(link => link.to === item.id && link.input === input)
      const options = document.entities.flatMap(source => source.id === item.id ? [] : Object.entries(COMPONENTS[source.kind].outputs).filter(([, signal]) => signal === type).map(([port]) => ({ value: `${source.id}/${port}`, label: `${COMPONENTS[source.kind].label} (${source.x}, ${source.y}) · ${port}` })))
      return <label className="field" key={input}><span>{input} <small>{type}</small></span><PaperSelect aria-label={`${input} signal source`} value={link ? `${link.from}/${link.output}` : ''} onChange={event => run(() => {
        if (!event.target.value) { if (link) model.disconnect(link.id); return }
        const [from, output] = event.target.value.split('/'); model.connect({ from, output, to: item.id, input })
      })}><option value="">No connection</option>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</PaperSelect></label>
    })}
    {Object.entries(definition.outputs).map(([port, type]) => <p className="micro-copy" key={port}>Output <strong>{port}</strong> · {type} · {document.links.filter(link => link.from === item.id && link.output === port).length}/8 destinations</p>)}
    <p className="micro-copy">Choose a source on the receiving component. Incompatible signals and loops are rejected.</p>
  </section>
}
export function Inspector({ snapshot, model, run, placingShore, onPlaceShore, resize, onHelp, onFocusTitle, inert = false }: { snapshot: EditorSnapshot; model: EditorModel; run: Run; placingShore: boolean; onPlaceShore: () => void; resize: ResizeControls; onHelp: (id: string) => void; onFocusTitle: () => void; inert?: boolean }) {
  const document = snapshot.document
  const item = snapshot.selectedIds.length === 1 ? document.entities.find(item => item.id === snapshot.selectedIds[0]) : undefined
  const definition = item ? COMPONENTS[item.kind] : undefined
  return <aside id="editor-details" className="inspector" aria-label="Map inspector" inert={inert}>
    <div className="panel-heading"><span>Details</span><span>{snapshot.selectedIds.length ? `${snapshot.selectedIds.length} selected` : 'Map'}</span></div>
    <AuthoringChecks issues={snapshot.playableIssues} document={document} model={model} onFocusTitle={onFocusTitle} />
    {item && definition ? <div className="selected-properties" key={item.id}>
      <div className="inspector-title"><span className="large-symbol"><MaterialIcon id={`component:${item.kind}`} /></span><div><div className="guide-heading"><h2>{definition.label}</h2><HelpButton topic={topicForComponent(item.kind)} onOpen={onHelp} /></div><p>{definition.category} · {item.width} × {item.height}</p></div></div>
      <section className="inspector-section"><h3>Placement</h3><div className="field-pair">
        <NumberField label="Column" value={item.x} min={0} max={document.dimensions.width - item.width} commit={x => run(() => model.move([item.id], x - item.x, 0))} />
        <NumberField label="Row" value={item.y} min={0} max={document.dimensions.height - item.height} commit={y => run(() => model.move([item.id], 0, y - item.y))} />
        <NumberField label={item.kind === 'foldingBridge' ? 'Bridge length' : 'Width'} value={item.width} min={definition.width[0]} max={definition.width[1]} commit={width => run(() => model.editEntity(item.id, { width }))} />
        <NumberField label="Height" value={item.height} min={definition.height[0]} max={definition.height[1]} commit={height => run(() => model.editEntity(item.id, { height }))} />
      </div></section>
      {componentDirectionGuidance(item.kind) && <p className="micro-copy">{componentDirectionGuidance(item.kind)}</p>}
      {item.kind === 'foldingBridge' && <p className="micro-copy">The anchor is the horizontal landing span. Right folds from its left hinge; left folds from its right hinge. The pale area above it must stay empty. Put the activation area on a solid shore. Tilt toward the arrow, align briefly, then cross after the bridge locks.</p>}
      {item.kind === 'ferryPlatform' && <p className="micro-copy">Board the ferry and tilt left or right. The two clamps at each berth catch it on arrival. To depart again, reboard, return the phone to neutral, then tilt away from the shore.</p>}
      {item.kind === 'tiltElevator' && <p className="micro-copy">Stand on the elevator and tilt forward or back to travel vertically. Return to neutral to stop. Its marked boarding area travels with the platform.</p>}
      {item.kind === 'prismBridge' && <p className="micro-copy">The bottom row contains a 12 px bridge deck. The mirror and receiver occupy opposite ends. Rotate from the calibrated phone pose until the light reaches the receiver, then hold briefly. The deck becomes solid and stays locked after success.</p>}
      {item.kind === 'blizzard' && <p className="micro-copy">Place this region over a Slope and aim its wind downhill. Voice protects the traveller only while their feet touch that slope. Jumping, flat ledges, wall climbing and rope hangs are unaffected. Snow themes paint the slope with deep snow.</p>}
      {item.kind === 'compassBeacon' && <p className="micro-copy">Legacy compass beacon: this imported component remains editable. Use Compass bridge for new direction mechanisms.</p>}
      {!!definition.sources.length && <section className="inspector-section"><div className="guide-heading"><h3>Sensor input</h3><HelpButton topic="activation" onOpen={onHelp} /></div>
        <label className="field"><span>Processed channel</span><PaperSelect aria-label="Processed channel" value={document.channels.find(channel => channel.id === item.binding)?.source ?? ''} onChange={event => run(() => model.bind(item.id, event.target.value as ChannelSource))}>{sensorSources(item).map(source => <option key={source} value={source}>{CHANNELS[source].label}</option>)}</PaperSelect></label>
        {(() => { const channel = document.channels.find(channel => channel.id === item.binding); if (!channel) return null; return <p className="micro-copy">{CHANNELS[channel.source].families.join(' + ')}<br />Equivalent control: {channel.fallback}</p> })()}
        {isMovingMarkedShore(item) && <p className="micro-copy">Marked shore is automatic: it follows the board, matches its width, and covers the board cell plus four cells above. Resize the board or drag a track point on the map.</p>}
        {isWindFieldControl(item) && <p className="micro-copy">The entire wind field accepts input, including while jumping. Move or resize the field to change both its wind reach and its Marked shore. In overlapping fields, choose the wind you want to control.</p>}
        {item.kind === 'windField' && item.definitionVersion === 1 && <><p className="micro-copy">Legacy wind uses a separate fixed Marked shore and its original input rules. Upgrade this wind to control it from anywhere inside its field. Saved Versions and publications keep their original wind.</p><button className="shore-place-button" onClick={() => run(() => { model.upgradeWindControls(item.id); if (placingShore) onPlaceShore() })}>Upgrade wind controls</button></>}
        {!isMovingMarkedShore(item) && (item.kind === 'ferryPlatform' || item.kind === 'tiltElevator') && <p className="micro-copy">The activation rectangle is saved at the starting position and follows this vehicle during play. Moving the vehicle or its first track point moves that rectangle too.</p>}
        {item.activation && <div className="marked-shore-editor"><h4>Marked shore <small>activation area · tiles</small></h4>
          <p className="micro-copy">{item.kind === 'ferryPlatform' || item.kind === 'tiltElevator' ? 'Keep the gold boarding area above the deck. It follows the vehicle during play.' : 'The gold area is where the traveller uses this sensor. Place its bottom edge on walkable ground.'}</p>
          <button className="shore-place-button" aria-pressed={placingShore} onClick={onPlaceShore}>{placingShore ? 'Cancel shore placement' : 'Place Marked shore on map'}</button>
          {placingShore && <p className="micro-copy">Click the new top-left tile. The mechanism stays in place. Escape cancels.</p>}
          <div className="field-pair">{(['x', 'y', 'width', 'height'] as const).map(key => <NumberField key={key} label={`Area ${key}`} value={item.activation![key]} min={key === 'x' || key === 'y' ? 0 : 1} max={key === 'x' ? document.dimensions.width - item.activation!.width : key === 'y' ? document.dimensions.height - item.activation!.height : key === 'width' ? document.dimensions.width - item.activation!.x : document.dimensions.height - item.activation!.y} commit={value => run(() => model.editEntity(item.id, { activation: { ...item.activation!, [key]: value } }))} />)}</div>
          {item.kind !== 'ferryPlatform' && item.kind !== 'tiltElevator' && <button className="text-button" disabled={item.activation.width === 3 && item.activation.height === 2} onClick={() => run(() => model.resetMarkedShore(item.id))}>Use standard 3 × 2 size</button>}
        </div>}
      </section>}
      {!!Object.keys(definition.parameters).length && <section className="inspector-section"><h3>Behaviour</h3>{Object.entries(definition.parameters).map(([key, parameter]) => item.kind === 'slope' && key === 'risesRight'
        ? <div className="slope-direction" role="group" aria-label="Slope direction" key={key}><p>Choose which end is higher.</p>{([false, true] as const).map(right => <button type="button" key={String(right)} aria-pressed={item.parameters.risesRight === right} onClick={() => run(() => model.parameters(item.id, { risesRight: right }))}><span aria-hidden="true">{right ? '◢' : '◣'}</span> {right ? 'Right high' : 'Left high'}</button>)}</div>
        : <ParameterField key={key} definition={parameter} value={item.parameters[key]} commit={value => run(() => model.parameters(item.id, { [key]: value }))} />)}</section>}
      {!!item.track.length && <section className="inspector-section"><h3>Track · {definition.track}</h3><p className="micro-copy">Point 1 moves the board start. Later numbered points change its route; drag them on the map. Every segment must stay clear of terrain.</p>
        {item.track.map((point, index) => <div className="track-row" key={index}><span>{index + 1}</span><NumberField label={`Point ${index + 1} ${definition.track === 'horizontal' ? 'column' : 'row'}`} value={definition.track === 'horizontal' ? point.x : point.y} min={0} max={definition.track === 'horizontal' ? document.dimensions.width - item.width : document.dimensions.height - item.height} commit={value => run(() => { const track = item.track.map((p, i) => i === index ? { ...p, [definition.track === 'horizontal' ? 'x' : 'y']: value } : p); model.editEntity(item.id, { track }) })} />{index > 0 && item.track.length > 2 && <button aria-label={`Remove point ${index + 1}`} onClick={() => run(() => model.editEntity(item.id, { track: item.track.filter((_, i) => i !== index) }))}>×</button>}</div>)}
        <button className="text-button" disabled={item.track.length >= 8} onClick={() => run(() => { const end = item.track.at(-1)!; model.editEntity(item.id, { track: [...item.track, { ...end, [definition.track === 'horizontal' ? 'x' : 'y']: (definition.track === 'horizontal' ? end.x : end.y) + 1 }] }) })}>+ Track point</button>
      </section>}
      <Connections item={item} document={document} model={model} run={run} />
      <button className="delete-button" onClick={() => run(() => model.remove([item.id]))}>Delete component</button>
    </div> : <>
      <div className="inspector-title"><span className="large-symbol">▤</span><div><h2>{snapshot.selectedIds.length ? 'Group selection' : 'Your paper stage'}</h2><p>{document.entities.length} components · {document.links.length} links</p></div></div>
      {snapshot.selectedIds.length > 1 && <section className="inspector-section"><p>Drag any selected component to move the group. Shift-click changes the selection.</p><button className="delete-button" onClick={() => run(() => model.remove(snapshot.selectedIds))}>Delete selected components</button></section>}
    </>}
    <ResizePanel document={document} resize={resize} onHelp={onHelp} />
    <details className="inspector-section entity-list"><summary>Scene contents ({document.entities.length})</summary>{document.entities.length ? document.entities.map(entity => <button key={entity.id} aria-pressed={snapshot.selectedIds.includes(entity.id)} onClick={() => model.select([entity.id])}><span className="scene-material"><MaterialIcon id={`component:${entity.kind}`} /><span>{COMPONENTS[entity.kind].label}</span></span><small>{entity.x},{entity.y}</small></button>) : <p className="micro-copy">Choose a component from the palette, then click the map.</p>}</details>
  </aside>
}
