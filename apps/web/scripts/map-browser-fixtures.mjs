/** Fictional authoring documents. All parsers come from the checkout under test. */
export function blankMap(contracts, width = 32, height = 18, title = 'Boundary browser fixture') {
  return { ...contracts.createLevelV2(title), assetPackId: 'glowworm-gouache-v1', themeId: 'glowworm-outdoor', dimensions: { width, height, tileSize: 32 }, terrain: Array(width * height).fill('empty'), decorations: { back: Array(width * height).fill('none'), front: Array(width * height).fill('none') }, entities: [], channels: [], links: [] }
}
export function component(contracts, kind, id, x, y, patch = {}) {
  const definition = contracts.COMPONENTS[kind]
  return { id, kind, definitionVersion: definition.version, x, y, width: definition.width[2], height: definition.height[2], rotation: 0, parameters: contracts.componentDefaults(kind), binding: null, activation: null, track: [], ...patch }
}
export function farEdgeMap(contracts, width, height) {
  const document = blankMap(contracts, width, height, `Capacity ${width} by ${height}`)
  document.entities = [component(contracts, 'playerSpawn', 'capacity-start', width - 12, height - 2), component(contracts, 'goal', 'capacity-goal', width - 2, height - 2)]
  document.terrain.fill('solid', (height - 1) * width)
  return contracts.parseLevelV2(document, 'playable')
}
export function denseByteMap(contracts, width = 1250) {
  const document = blankMap(contracts, width, 12, 'Byte budget fixture')
  document.channels = Array.from({ length: 32 }, (_, index) => ({ id: `channel-${String(index).padStart(2, '0')}-${'x'.repeat(50)}`, source: 'tiltX', fallback: contracts.CHANNELS.tiltX.fallback }))
  document.entities = Array.from({ length: 256 }, (_, index) => {
    const x = index * 4
    return component(contracts, 'railPlatform', `rail-${String(index).padStart(3, '0')}-${'x'.repeat(54)}`, x, 4, { definitionVersion: 1, width: 3, height: 1, binding: document.channels[index % 32].id, activation: { x, y: 7, width: 3, height: 2 }, track: Array.from({ length: 8 }, (_, step) => ({ x: step % 2 ? width - 3 : x, y: 4 })) })
  })
  document.terrain.fill('oneWay'); document.terrain.fill('empty', width * 4, width * 5)
  document.decorations.back.fill('cloud'); document.decorations.front.fill('cloud')
  return contracts.parseLevelV2(document)
}
export function boundaryMap(contracts) {
  const document = blankMap(contracts, 64, 48, 'Complete boundary geometry')
  const channel = source => {
    const id = `boundary-${source}`
    if (!document.channels.some(item => item.id === id)) document.channels.push({ id, source, fallback: contracts.CHANNELS[source].fallback })
    return id
  }
  const sensor = (kind, id, x, y, patch = {}) => component(contracts, kind, id, x, y, { binding: channel(contracts.COMPONENTS[kind].sources[0]), activation: { x, y: y + 2, width: 3, height: 2 }, ...patch })
  document.entities = [
    component(contracts, 'playerSpawn', 'boundary-start', 54, 44), component(contracts, 'goal', 'boundary-goal', 60, 44),
    sensor('railPlatform', 'boundary-ferry', 10, 10, { definitionVersion: 1, width: 4, height: 1, activation: { x: 10, y: 8, width: 5, height: 2 }, track: [{ x: 10, y: 10 }, { x: 30, y: 10 }, { x: 50, y: 10 }] }),
    sensor('tiltElevator', 'boundary-elevator', 5, 40, { definitionVersion: 1, width: 3, height: 1, activation: { x: 5, y: 38, width: 3, height: 2 }, track: [{ x: 5, y: 40 }, { x: 5, y: 25 }, { x: 5, y: 5 }] }),
    sensor('foldingBridge', 'boundary-fold', 40, 30, { width: 4, height: 1 }),
    sensor('stabilityBridge', 'boundary-compass', 8, 20),
    component(contracts, 'gate', 'boundary-gate', 32, 25),
  ]
  document.links = [{ id: 'boundary-link', from: 'boundary-compass', output: 'active', to: 'boundary-gate', input: 'open' }]
  for (let x = 52; x <= 62; x++) document.terrain[45 * 64 + x] = 'solid'
  document.terrain[22 * 64 + 30] = 'solid'
  document.decorations.back[40 * 64 + 20] = 'cloud'; document.decorations.front[40 * 64 + 60] = 'star'
  return contracts.parseLevelV2(document, 'playable')
}
export function foldingMap(contracts) {
  const document = blankMap(contracts, 64, 48, 'Folding swing fit fixture'), source = contracts.COMPONENTS.foldingBridge.sources[0]
  document.channels = [{ id: 'fold-input', source, fallback: contracts.CHANNELS[source].fallback }]
  document.entities = [component(contracts, 'foldingBridge', 'fold-fit', 40, 30, { width: 4, height: 1, binding: 'fold-input', activation: { x: 40, y: 31, width: 3, height: 2 } })]
  return contracts.parseLevelV2(document)
}
export function paintedCropMap(contracts) {
  const document = blankMap(contracts, 32, 18, 'Four-sided paint crop')
  document.terrain[0] = 'solid'; document.decorations.back[17 * 32 + 31] = 'cloud'; document.decorations.front[17 * 32 + 1] = 'star'
  return contracts.parseLevelV2(document)
}
/** Independent expected value; the UI must supply the actual transaction. */
export function expectedWindow(source, { originX, originY, width, height }) {
  const value = structuredClone(source), old = source.dimensions
  const cells = (layer, empty) => Array.from({ length: width * height }, (_, index) => {
    const x = index % width + originX, y = Math.floor(index / width) + originY
    return x >= 0 && y >= 0 && x < old.width && y < old.height ? layer[y * old.width + x] : empty
  })
  value.dimensions = { width, height, tileSize: 32 }
  value.terrain = cells(source.terrain, 'empty'); value.decorations.back = cells(source.decorations.back, 'none'); value.decorations.front = cells(source.decorations.front, 'none')
  for (const entity of value.entities) {
    entity.x -= originX; entity.y -= originY
    for (const point of entity.track) { point.x -= originX; point.y -= originY }
    if (entity.activation) { entity.activation.x -= originX; entity.activation.y -= originY }
  }
  return value
}
