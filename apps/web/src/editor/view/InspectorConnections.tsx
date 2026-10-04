import { PaperSelect } from '../../ui/PaperSelect'
import { COMPONENTS, V2_LIMITS } from '@journalocracy/contracts'
import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import type { EditorModel } from '../core/editor-model'
import type { ConnectionPicker } from './use-connection-picker'

const INPUT_LABELS: Record<string, string> = { enabled: 'Allow this mechanism to work', open: 'Keep this gate open', toggle: 'Toggle this gate' }
const OUTPUT_LABELS: Record<string, string> = { active: 'While activated', pulse: 'Each trigger' }
const inputLabel = (input: string) => INPUT_LABELS[input] ?? input
const outputLabel = (output: string) => OUTPUT_LABELS[output] ?? output

export function InspectorConnections({ item, document, model, run, connection }: { item: LevelEntity; document: LevelDocumentV2; model: EditorModel; run: (action: () => unknown) => void; connection?: ConnectionPicker }) {
  const definition = COMPONENTS[item.kind]
  const inputs = Object.entries(definition.inputs), outputs = Object.entries(definition.outputs)
  if (!inputs.length && !outputs.length) return null
  const outgoing = document.links.filter(link => link.from === item.id)
  const picking = connection?.selection?.from === item.id ? connection.selection : null
  const destination = picking?.to ? document.entities.find(entity => entity.id === picking.to) : undefined
  const preview = picking ? connection?.preview : null
  const replacedSource = preview?.replaced ? document.entities.find(entity => entity.id === preview.replaced!.from) : undefined
  return <section className="inspector-section inspector-connections"><h3>Connections</h3>
    {inputs.length > 0 && <div className="connection-inputs"><h4>This object is controlled by</h4>{inputs.map(([input, type]) => {
      const link = document.links.find(link => link.to === item.id && link.input === input)
      const options = document.entities.flatMap(source => source.id === item.id ? [] : Object.entries(COMPONENTS[source.kind].outputs).filter(([, signal]) => signal === type).map(([port]) => ({ value: `${source.id}/${port}`, label: `${COMPONENTS[source.kind].label} (${source.x}, ${source.y}) · ${outputLabel(port)}` })))
      return <label className="field" key={input}><span>{inputLabel(input)}</span><PaperSelect aria-label={`${input} signal source`} value={link ? `${link.from}/${link.output}` : ''} onChange={event => run(() => {
        if (!event.target.value) { if (link) model.disconnect(link.id); return }
        const [from, output] = event.target.value.split('/'); model.connect({ from, output, to: item.id, input })
      })}><option value="">{input === 'enabled' ? 'Always allowed' : 'No connection'}</option>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</PaperSelect></label>
    })}</div>}
    {outputs.length > 0 && <div className="connection-outputs"><h4>Send to other objects</h4>{outputs.map(([output]) => <div className="connection-output" key={output}>
      <span>{outputLabel(output)}</span>
      <ul>{outgoing.filter(link => link.output === output).map(link => {
        const target = document.entities.find(entity => entity.id === link.to)!
        const label = `${COMPONENTS[target.kind].label} (${target.x}, ${target.y})`
        return <li key={link.id}><button className="text-button" onClick={() => model.select([target.id])} aria-label={`Select ${label}`}><span>{label}</span><small>{inputLabel(link.input)}</small></button><button className="text-button" aria-label={`Disconnect ${label} ${link.input}`} onClick={() => run(() => model.disconnect(link.id))}>Disconnect</button></li>
      })}</ul>
      {!outgoing.some(link => link.output === output) && <p className="micro-copy">No destination connected.</p>}
      {connection && <button data-connection-start={item.id} aria-expanded={picking?.output === output} onClick={() => connection.start(item.id, output)}>Connect to…</button>}
    </div>)}<p className="micro-copy">{outgoing.length}/{V2_LIMITS.fanOut} connections from this object.</p></div>}
    {picking && connection && <div className="connection-picker" aria-label="Connect this source" onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); connection.cancel(true) }
    }}>
      <h4>Choose a destination</h4><p className="micro-copy">Pick a dashed object on the map or choose it below. The connection is applied when you confirm.</p>
      {outputs.length > 1 && <label className="field"><span>Send</span><PaperSelect aria-label="Connection output" value={picking.output} onChange={event => connection.chooseOutput(event.target.value)}>{outputs.map(([output]) => <option key={output} value={output}>{outputLabel(output)}</option>)}</PaperSelect></label>}
      <label className="field"><span>Destination</span><PaperSelect autoFocus aria-label="Connection destination" value={picking.to} onChange={event => connection.chooseTarget(event.target.value)}><option value="">Choose an object…</option>{connection.targets.filter((target, index, targets) => targets.findIndex(other => other.id === target.id) === index).map(target => <option key={target.id} value={target.id}>{target.label}</option>)}</PaperSelect></label>
      {!connection.targets.length && <p className="micro-copy">No other object accepts this signal. Add a compatible receiving mechanism first.</p>}
      {destination && <label className="field"><span>Action on destination</span><PaperSelect aria-label="Connection destination action" value={picking.input} onChange={event => connection.chooseInput(event.target.value)}>{!picking.input && <option value="">Choose an action…</option>}{connection.targets.filter(target => target.id === picking.to).map(target => <option key={target.input} value={target.input}>{inputLabel(target.input)}</option>)}</PaperSelect></label>}
      {preview && !preview.valid && <p className="connection-error" role="alert">{preview.reason}</p>}
      {preview?.valid && preview.alreadyConnected && <p className="micro-copy">This source is already connected to that action.</p>}
      {preview?.valid && preview.replaced && !preview.alreadyConnected && <p className="connection-replacement" role="status">Replaces {replacedSource ? COMPONENTS[replacedSource.kind].label : 'the current source'} for this action. Undo restores its connection.</p>}
      <div className="connection-picker-actions"><button className="primary-button" disabled={!preview?.valid || preview.alreadyConnected} onClick={connection.commit}>{preview?.valid && preview.alreadyConnected ? 'Already connected' : preview?.replaced ? 'Replace connection' : 'Connect'}</button><button onClick={() => connection.cancel(true)}>Cancel connection</button></div>
    </div>}
    <details className="connection-port-details"><summary>Signal details</summary>{inputs.map(([input, type]) => <p className="micro-copy" key={input}>Input {input} · {type}</p>)}{outputs.map(([output, type]) => <p className="micro-copy" key={output}>Output {output} · {type}</p>)}<p className="micro-copy">Connected ports must have the same signal type. Loops are rejected.</p></details>
  </section>
}
