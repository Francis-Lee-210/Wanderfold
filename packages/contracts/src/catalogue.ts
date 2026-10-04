/** Declarative authoring data only. A catalogue entry is not runtime support. */
export const SENSOR_FAMILIES = ['accelerometer', 'gyroscope', 'magnetometer', 'microphone', 'camera', 'proximity', 'ambientLight', 'barometer', 'location'] as const;
export type SensorFamily = typeof SENSOR_FAMILIES[number];
export type SignalType = 'value' | 'held' | 'pulse';
export type FallbackControl = 'slider' | 'dial' | 'hold' | 'pulse' | 'colour' | 'choice';
export interface ChannelDefinition {
  readonly label: string;
  readonly signal: SignalType;
  readonly min: number;
  readonly max: number;
  readonly families: readonly SensorFamily[];
  readonly fallback: FallbackControl;
}

export const CHANNELS = {
  tiltX: { label: 'Left/right tilt', signal: 'value', min: -1000, max: 1000, families: ['accelerometer'], fallback: 'slider' },
  tiltY: { label: 'Forward/back tilt', signal: 'value', min: -1000, max: 1000, families: ['accelerometer'], fallback: 'slider' },
  motionPulse: { label: 'Gentle motion pulse', signal: 'pulse', min: 0, max: 1, families: ['accelerometer'], fallback: 'pulse' },
  stability: { label: 'Hold steady', signal: 'value', min: 0, max: 1000, families: ['accelerometer', 'gyroscope'], fallback: 'hold' },
  relativeRotation: { label: 'Relative rotation', signal: 'value', min: -1000, max: 1000, families: ['accelerometer', 'gyroscope'], fallback: 'dial' },
  heading: { label: 'Magnetic heading', signal: 'value', min: 0, max: 1000, families: ['accelerometer', 'magnetometer'], fallback: 'dial' },
  audioLevel: { label: 'Relative sound level', signal: 'value', min: 0, max: 1000, families: ['microphone'], fallback: 'slider' },
  audioPulse: { label: 'Sound rhythm', signal: 'pulse', min: 0, max: 1, families: ['microphone'], fallback: 'pulse' },
  pitch: { label: 'Calibrated pitch', signal: 'value', min: 0, max: 1000, families: ['microphone'], fallback: 'choice' },
  cameraHue: { label: 'Camera colour', signal: 'value', min: 0, max: 1000, families: ['camera'], fallback: 'colour' },
  cameraLuminance: { label: 'Camera brightness', signal: 'value', min: 0, max: 1000, families: ['camera'], fallback: 'slider' },
  proximityRelease: { label: 'Near, then uncover', signal: 'pulse', min: 0, max: 1, families: ['proximity'], fallback: 'pulse' },
  ambientLux: { label: 'Ambient light', signal: 'value', min: 0, max: 1000, families: ['ambientLight'], fallback: 'slider' },
  pressure: { label: 'Relative air pressure', signal: 'value', min: -1000, max: 1000, families: ['barometer'], fallback: 'slider' },
  regionSeed: { label: 'Coarse region sample', signal: 'value', min: 0, max: 1000, families: ['location'], fallback: 'choice' },
} as const satisfies Readonly<Record<string, ChannelDefinition>>;
export type ChannelSource = keyof typeof CHANNELS;

export type ParameterDefinition =
  | { readonly type: 'integer'; readonly label: string; readonly min: number; readonly max: number; readonly default: number; readonly unit: string }
  | { readonly type: 'boolean'; readonly label: string; readonly default: boolean }
  | { readonly type: 'enum'; readonly label: string; readonly values: readonly string[]; readonly default: string };
export type ParameterValue = number | boolean | string;
export interface ComponentDefinition {
  readonly version: 1 | 2;
  readonly supportedVersions: readonly number[];
  readonly label: string;
  readonly category: 'journey' | 'hazard' | 'mechanism' | 'station' | 'laboratory';
  readonly visualId: string;
  readonly width: readonly [min: number, max: number, initial: number];
  readonly height: readonly [min: number, max: number, initial: number];
  readonly occupancy: 'exclusive' | 'region';
  readonly terrain: 'empty' | 'nonSolid' | 'any';
  readonly track: 'none' | 'horizontal' | 'vertical';
  readonly sources: readonly ChannelSource[];
  readonly parameters: Readonly<Record<string, ParameterDefinition>>;
  readonly parametersByVersion?: Readonly<Record<number, Readonly<Record<string, ParameterDefinition>>>>;
  readonly inputs: Readonly<Record<string, SignalType>>;
  readonly outputs: Readonly<Record<string, SignalType>>;
}
const integer = (label: string, min: number, max: number, initial: number, unit = ''): ParameterDefinition => ({ type: 'integer', label, min, max, default: initial, unit });
const flag = (label: string, initial: boolean): ParameterDefinition => ({ type: 'boolean', label, default: initial });
const dwell = integer('Hold time', 100, 10000, 800, 'ms');
const target = integer('Target', -1000, 1000, 0, 'normalized');
const tolerance = integer('Tolerance', 20, 500, 150, 'normalized');
const latch = flag('Keep activated', true);
const enabled = { enabled: 'held' } as const;
const active = { active: 'held' } as const;

function component(label: string, category: ComponentDefinition['category'], overrides: Partial<Omit<ComponentDefinition, 'label' | 'category'>> = {}): ComponentDefinition {
  return { version: 1, supportedVersions: [1], label, category, visualId: '', width: [1, 1, 1], height: [1, 1, 1], occupancy: 'exclusive', terrain: 'empty', track: 'none', sources: [], parameters: {}, inputs: {}, outputs: {}, ...overrides };
}
function station(label: string, source: ChannelSource, parameters: Readonly<Record<string, ParameterDefinition>> = { target, tolerance, dwellMs: dwell, latch }): ComponentDefinition {
  return component(label, 'station', { sources: [source], parameters, inputs: enabled, outputs: active });
}

const definitions = {
  playerSpawn: component('Traveller start', 'journey', { terrain: 'nonSolid' }),
  goal: component('Exit light', 'journey', { terrain: 'nonSolid' }),
  checkpoint: component('Rest lantern', 'journey', { terrain: 'nonSolid' }),
  spikeUp: component('Upward spikes', 'hazard', { version: 2, supportedVersions: [1, 2], terrain: 'any' }),
  spikeDown: component('Downward spikes', 'hazard', { version: 2, supportedVersions: [1, 2], terrain: 'any' }),
  spikeLeft: component('Leftward spikes', 'hazard', { version: 2, supportedVersions: [1, 2], terrain: 'any' }),
  spikeRight: component('Rightward spikes', 'hazard', { version: 2, supportedVersions: [1, 2], terrain: 'any' }),
  gate: component('Paper gate', 'mechanism', { height: [1, 8, 3], parameters: { initiallyOpen: flag('Initially open', false) }, inputs: { open: 'held', toggle: 'pulse' } }),
  railPlatform: component('Tilt rail', 'mechanism', { version: 2, supportedVersions: [1, 2], width: [2, 8, 3], track: 'horizontal', sources: ['tiltX'], parameters: { speed: integer('Maximum speed', 16, 256, 96, 'px/s') }, inputs: enabled }),
  ferryPlatform: component('Sway ferry', 'mechanism', { version: 2, supportedVersions: [1, 2], width: [2, 8, 3], track: 'horizontal', sources: ['tiltX'], parameters: { speed: integer('Maximum speed', 16, 256, 96, 'px/s') }, inputs: enabled }),
  tiltElevator: component('Tilt elevator', 'mechanism', { version: 2, supportedVersions: [1, 2], width: [2, 8, 3], track: 'vertical', sources: ['tiltY'], parameters: { speed: integer('Maximum speed', 16, 192, 64, 'px/s') }, inputs: enabled }),
  windField: component('Folded wind', 'mechanism', { version: 2, supportedVersions: [1, 2], width: [1, 16, 4], height: [1, 16, 3], occupancy: 'region', terrain: 'any', sources: ['tiltX', 'tiltY', 'audioLevel'], parameters: { force: integer('Maximum force', 0, 1200, 500, 'px/s²'), axis: { type: 'enum', label: 'Direction', values: ['horizontal', 'vertical'], default: 'horizontal' } }, inputs: enabled }),
  stabilityBridge: component('Steady light bridge', 'mechanism', { width: [1, 16, 4], sources: ['stability'], parameters: { threshold: integer('Stability threshold', 0, 1000, 750), chargeMs: integer('Charge time', 100, 10000, 1800, 'ms'), graceMs: integer('Wobble grace', 0, 2000, 300, 'ms'), holdMs: integer('Bridge duration', 500, 30000, 8000, 'ms') }, inputs: enabled, outputs: active }),
  resonanceSwitch: component('Resonance stone', 'station', { sources: ['motionPulse'], parameters: { cooldownMs: integer('Cooldown', 100, 10000, 800, 'ms') }, inputs: enabled, outputs: { pulse: 'pulse' } }),
  prismWheel: station('Prism wheel', 'relativeRotation'),
  prismBridge: component('Prism bridge', 'mechanism', { version: 2, supportedVersions: [1, 2], width: [4, 12, 6], height: [3, 3, 3], sources: ['relativeRotation'], parameters: { target, tolerance, dwellMs: dwell }, inputs: enabled, outputs: active }),
  compassBeacon: station('Compass windmill', 'heading', { target: integer('Heading target', 0, 1000, 250), tolerance, minQuality: integer('Minimum heading quality', 0, 1000, 500), dwellMs: dwell, latch }),
  compassBridge: component('Compass bridge', 'mechanism', { version: 2, supportedVersions: [1, 2], width: [8, 8, 8], height: [8, 8, 8], sources: ['heading'], parameters: { direction: { type: 'enum', label: 'Target direction', values: ['north', 'east', 'south', 'west'], default: 'north' }, toleranceDegrees: integer('Direction tolerance', 15, 45, 30, '°'), dwellMs: integer('Hold to lock', 500, 3000, 1000, 'ms'), minQuality: integer('Minimum heading quality', 0, 1000, 500) }, outputs: active }),
  echoBellows: station('Echo bellows', 'audioLevel', { threshold: integer('Sound threshold', 50, 1000, 500), chargeMs: integer('Inflation time', 100, 10000, 1500, 'ms'), latch }),
  rhythmLock: station('Rhythm lock', 'audioPulse', { beats: integer('Beats', 2, 6, 3), intervalMs: integer('Beat interval', 200, 3000, 600, 'ms'), toleranceMs: integer('Timing tolerance', 50, 500, 200, 'ms'), latch }),
  pitchBloom: station('Pitch bloom', 'pitch', { target: integer('Pitch target', 0, 1000, 750), tolerance, minConfidence: integer('Minimum pitch confidence', 0, 1000, 700), dwellMs: dwell, latch }),
  colourLens: station('Borrowed colour', 'cameraHue', { target: integer('Hue target', 0, 1000, 0), tolerance: integer('Hue tolerance', 20, 250, 80), minSaturation: integer('Minimum saturation', 0, 1000, 300), dwellMs: integer('Colour dwell', 100, 10000, 500, 'ms'), latch }),
  shadowGate: station('Camera shadow', 'cameraLuminance', { threshold: integer('Shadow threshold', 0, 1000, 300), hysteresis: integer('Brightness hysteresis', 10, 300, 100), dwellMs: integer('Shadow dwell', 100, 10000, 400, 'ms'), latch }),
  proximityWard: component('Uncover ward', 'laboratory', { sources: ['proximityRelease'], parameters: { durationMs: integer('Shield duration', 1000, 30000, 8000, 'ms') }, inputs: enabled, outputs: active }),
  ambientBloom: { ...station('Ambient light bloom', 'ambientLux', { threshold: integer('Light threshold', 0, 1000, 600), hysteresis: integer('Light hysteresis', 10, 300, 100), dwellMs: integer('Light dwell', 100, 10000, 500, 'ms'), latch }), category: 'laboratory' },
  pressureLift: component('Pressure island', 'laboratory', { version: 2, supportedVersions: [1, 2], width: [2, 8, 3], track: 'vertical', sources: ['pressure'], parameters: { ballast: integer('Ballast', -1000, 1000, 0), speed: integer('Maximum speed', 16, 192, 64, 'px/s') }, inputs: enabled }),
  regionStar: component('Region constellation', 'laboratory', { sources: ['regionSeed'], parameters: { defaultSeed: integer('Default constellation', 0, 1000, 734) }, inputs: enabled, outputs: active }),
  foldingBridge: component('Folding bridge', 'mechanism', { width: [3, 8, 4], sources: ['tiltX'], parameters: { foldDirection: { type: 'enum', label: 'Fold direction', values: ['right', 'left'], default: 'right' }, target: integer('Tilt alignment', 300, 900, 650), tolerance: integer('Alignment tolerance', 10, 100, 100), dwellMs: integer('Lock alignment time', 200, 2000, 500, 'ms') }, outputs: active }),
  slope: component('Limestone slope', 'journey', { width: [2, 32, 8], height: [1, 16, 3], parameters: { risesRight: flag('Rise toward right', true) } }),
  slideZone: component('Tilt slide reach', 'journey', { version: 2, supportedVersions: [1, 2], width: [2, 128, 12], height: [1, 64, 8], occupancy: 'region', terrain: 'any', sources: ['tiltX'], parameters: { speed: integer('Slide speed', 240, 520, 360, 'px/s'), direction: { type: 'enum', label: 'Slide direction', values: ['left', 'right', 'both'], default: 'both' } }, parametersByVersion: { 1: { speed: integer('Slide speed', 240, 520, 360, 'px/s') } } }),
  headlamp: component('Sound headlamp reach', 'journey', { width: [2, 128, 32], height: [1, 64, 18], occupancy: 'region', terrain: 'any', sources: ['audioPulse'], parameters: { durationMs: integer('Lamp duration', 3000, 30000, 18000, 'ms'), radius: integer('Short lamp reach', 64, 240, 160, 'px') } }),
  lightSwarm: component('Guiding light colony', 'journey', { width: [1, 4, 2], height: [1, 4, 2], occupancy: 'region', terrain: 'any', sources: ['audioPulse'], parameters: { travel: integer('Flight to right', 32, 960, 480, 'px'), durationMs: integer('Light hold', 10000, 60000, 35000, 'ms'), radius: integer('Light reach', 160, 480, 320, 'px') } }),
  glowThread: component('Glowworm feeding thread', 'hazard', { height: [1, 24, 4], occupancy: 'region', terrain: 'any', parameters: { inset: integer('Thread inset from top', 0, 24, 0, 'px'), clearance: integer('Shorten thread tip', 0, 31, 0, 'px') } }),
  sideCurrent: component('Intermittent rock current', 'hazard', { width: [2, 24, 6], height: [1, 8, 2], occupancy: 'region', terrain: 'any', parameters: { force: integer('Push right', 200, 2000, 1200, 'px/s²'), periodMs: integer('Water cycle', 3000, 12000, 6000, 'ms') } }),
  crumblingLedge: component('Cracking limestone ledge', 'hazard', { width: [1, 12, 3], parameters: { warningMs: integer('Cracking warning', 500, 3000, 1200, 'ms') } }),
  lowArch: component('Low limestone arch', 'hazard', { width: [2, 16, 5], height: [1, 12, 2] }),
  fixedLamp: component('Cave safety lamp', 'journey', { occupancy: 'region', terrain: 'any', parameters: { radius: integer('Safe light reach', 96, 480, 240, 'px') } }),
  rockfall: component('Falling rock reach', 'hazard', { width: [1, 12, 3], height: [3, 64, 12], occupancy: 'region', terrain: 'any', parameters: { warningMs: integer('Pebble warning', 800, 4000, 1800, 'ms'), periodMs: integer('Repeat cycle', 4000, 20000, 8000, 'ms'), speed: integer('Fall speed', 80, 480, 240, 'px/s') } }),
  avalanche: component('Avalanche chute', 'hazard', { width: [2, 16, 5], height: [4, 64, 20], occupancy: 'region', terrain: 'any', parameters: { warningMs: integer('Rumble warning', 1200, 5000, 2400, 'ms'), periodMs: integer('Repeat cycle', 8000, 30000, 16000, 'ms'), speed: integer('Snow front speed', 96, 480, 192, 'px/s') } }),
  blizzard: component('Voice against the blizzard', 'hazard', { width: [2, 32, 8], height: [2, 64, 8], occupancy: 'region', terrain: 'any', sources: ['audioLevel'], parameters: { threshold: integer('Voice threshold', 100, 900, 400), force: integer('Wind strength', 100, 1600, 800, 'normalized'), blowsLeft: flag('Wind blows left', true), graceMs: integer('Breathing grace', 200, 2000, 900, 'ms') } }),
  climbWall: component('Climbable rock wall', 'journey', { width: [1, 8, 2], height: [3, 64, 14], occupancy: 'region', terrain: 'any', parameters: { speed: integer('Climbing speed', 24, 120, 64, 'px/s') } }),
  piton: component('Voice-set safety piton', 'mechanism', { occupancy: 'region', terrain: 'any', sources: ['audioPulse'], parameters: { ropeLength: integer('Safety rope length', 48, 240, 112, 'px') } }),
  flameVent: component('Flame vent', 'hazard', { width: [1, 4, 1], height: [1, 6, 3], occupancy: 'region', terrain: 'any', parameters: { dormantMs: integer('Clear interval', 800, 10000, 1800, 'ms'), warningMs: integer('Warning', 600, 4000, 1200, 'ms'), activeMs: integer('Eruption', 300, 3000, 700, 'ms'), coolingMs: integer('Cooling', 200, 3000, 500, 'ms'), phaseMs: integer('Cycle offset', 0, 10000, 0, 'ms') } }),
  fallZone: component('Dangerous fall reach', 'hazard', { width: [1, 128, 24], height: [1, 64, 64], occupancy: 'region', terrain: 'any', parameters: { distance: integer('Fatal drop distance', 128, 640, 224, 'px') } }),
  quietCrystal: station('Quiet crystal', 'audioLevel', { threshold: integer('Quiet threshold', 0, 1000, 200), hysteresis: integer('Sound hysteresis', 10, 300, 100), dwellMs: integer('Quiet dwell', 100, 10000, 1000, 'ms'), latch }),
} as const satisfies Readonly<Record<string, ComponentDefinition>>;
export type ComponentKind = keyof typeof definitions;
function freeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
// Display-copy changes cannot rename an asset. Packs resolve these stable IDs.
export const COMPONENTS = freeze(Object.fromEntries(Object.entries(definitions).map(([kind, definition]) => [kind, { ...definition, visualId: `component.${kind}` }])) as { readonly [K in ComponentKind]: ComponentDefinition });
export const COMPONENT_KINDS: readonly ComponentKind[] = Object.freeze(Object.keys(COMPONENTS) as ComponentKind[]);
freeze(CHANNELS);

export function componentParameters(kind: ComponentKind, definitionVersion: number = COMPONENTS[kind].version): Readonly<Record<string, ParameterDefinition>> {
  const definition = COMPONENTS[kind];
  return definition.parametersByVersion?.[definitionVersion] ?? definition.parameters;
}

export function componentDefaults(kind: ComponentKind, definitionVersion: number = COMPONENTS[kind].version): Record<string, ParameterValue> {
  return Object.fromEntries(Object.entries(componentParameters(kind, definitionVersion)).map(([key, definition]) => [key, definition.default]));
}
