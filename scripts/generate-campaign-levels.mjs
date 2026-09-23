import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  CHANNELS, COMPONENTS, componentDefaults, canonicalHash, parseLevelV2,
} from '../packages/contracts/dist/index.js';

// Authoring source for the eight active stages revised after the mechanism review.
// Other bundled stages and historical workshop/replay snapshots are untouched.
// Run after building contracts: node scripts/generate-campaign-levels.mjs [--check]
const check = process.argv.includes('--check');
if (process.argv.slice(2).some(arg => arg !== '--check')) throw new Error('Expected only --check');
const directory = fileURLToPath(new URL('../apps/mobile/assets/levels/', import.meta.url));
const manifestPath = `${directory}campaign.json`;
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

// Fixed marked shores share one visible footprint. Their authored bottom is
// the standing floor; travelling deck marks keep their carrier's dimensions.
const FIXED_MARK = { width: 3, height: 2 };
function shore(x, floor) {
  return { x, y: floor - FIXED_MARK.height, ...FIXED_MARK };
}

class Room {
  constructor(id, title, width, height) {
    this.id = id;
    this.document = {
      schemaVersion: 2, rulesVersion: 'swaybound-1', assetPackId: 'paper-theatre-v1', title,
      dimensions: { width, height, tileSize: 32 },
      terrain: Array(width * height).fill('empty'),
      decorations: { back: Array(width * height).fill('none'), front: Array(width * height).fill('none') },
      channels: [], entities: [], links: [],
    };
  }
  rect(x, y, width, height, kind = 'solid') {
    const size = this.document.dimensions;
    for (let row = y; row < y + height; row++) for (let col = x; col < x + width; col++) {
      if (col < 0 || col >= size.width || row < 0 || row >= size.height) throw new Error(`${this.id}: terrain bounds`);
      this.document.terrain[row * size.width + col] = kind;
    }
    return this;
  }
  land(x, width, top) { return this.rect(x, top, width, this.document.dimensions.height - top); }
  item(id, kind, x, y, options = {}) {
    const definition = COMPONENTS[kind];
    if (!definition) throw new Error(`Build the updated contracts before generating ${kind}`);
    const source = options.source ?? definition.sources[0];
    const binding = source ? `${id}-input` : null;
    if (source) this.document.channels.push({ id: binding, source, fallback: CHANNELS[source].fallback });
    this.document.entities.push({
      id, kind, definitionVersion: options.definitionVersion ?? definition.version, x, y,
      width: options.width ?? definition.width[2], height: options.height ?? definition.height[2],
      rotation: 0, parameters: { ...componentDefaults(kind), ...options.parameters }, binding,
      activation: source ? options.activation : null, track: options.track ?? [],
    });
    return this;
  }
  start(x, y, id = 'traveller') { return this.item(id, 'playerSpawn', x, y); }
  exit(x, y, id = 'exit') { return this.item(id, 'goal', x, y); }
  rest(id, x, y) { return this.item(id, 'checkpoint', x, y); }
  spike(id, x, y) { return this.item(id, 'spikeUp', x, y); }
  link(from, to, input = 'enabled', output = 'active') {
    this.document.links.push({ id: `${from}-${to}`, from, output, to, input }); return this;
  }
  ferry(id, x, y, end, width = 3) {
    return this.item(id, 'ferryPlatform', x, y, {
      width, parameters: { speed: 96 }, activation: { x, y: y - 2, width, height: 3 },
      track: [{ x, y }, { x: end, y }],
    });
  }
  elevator(id, x, y, upper, width = 4) {
    // The shaft is clear through the lower floor. The lower dock is adjacent
    // to a safe bank; no terrain may pass through a moving solid platform.
    this.rect(x, upper, width, this.document.dimensions.height - upper, 'empty');
    return this.item(id, 'tiltElevator', x, y, {
      width, parameters: { speed: 80 }, activation: { x, y: y - 2, width, height: 3 },
      track: [{ x, y }, { x, y: upper }],
    });
  }
  prism(id, x, deck, activation, parameters, definitionVersion = 1) {
    return this.item(id, 'prismBridge', x, deck - 2, {
      width: 8, height: 3, activation, parameters, definitionVersion,
    });
  }
}

const rooms = [];
function stage(id, title, width, height, summary, briefing, author) {
  const room = new Room(id, title, width, height); author(room);
  rooms.push({ room, summary, briefing });
}

stage('sway-channel', '1-2 · Sway Channel', 32, 18,
  'Board a paper ferry, release its berth with a deliberate tilt, and dock at the far shore.', [
    "Walk onto the ferry at the end of the starting shore. Its gold control area travels with the boat; only a traveller standing on its deck can drive it.",
    "The yellow hint shows when phone tilt is ready. If access is needed, tap that hint. Hold your comfortable playing grip still for calibration, centre briefly, then tilt right to leave the berth. The boat carries you across; centring stops it partway.",
    "The far berth catches the ferry automatically. Walk off onto the shore and continue to the exit; an empty boat stays docked even if you keep tilting.",
    "To sail back, step ashore and board again, centre briefly, then tilt left. Falling restores the rest lantern and the boat saved there. Retry starts the room again.",
  ], r => {
    r.land(0, 12, 16).land(20, 12, 16).start(2, 15).exit(29, 15).rest('channel-lantern', 8, 15)
      .ferry('channel-ferry', 12, 16, 17);
  });

stage('windridge-walk', '1-3 · Foldlift Walk', 24, 24,
  'Ride a tilt elevator to the ridge, then use ordinary held jumps between the columns.', [
    "Walk from the first lantern onto the elevator. Stop near the middle of its deck. Its gold control area moves with you.",
    "Watch the yellow hint while your comfortable playing grip calibrates; tap the hint only if access is needed. Once ready, centre briefly to release the dock, then tilt forward to rise or back to descend. Centring stops the elevator.",
    "The upper floor catches the elevator. Keep the phone centred, move toward the right edge and jump to the broad column and its rest lantern.",
    "Use normal held jumps to reach the next two higher columns and the exit. The deep pits are lined with spikes and return you to the upper lantern for a short retry.",
  ], r => {
    r.land(0, 24, 22).land(11, 3, 18).land(16, 2, 16).land(20, 4, 14)
      .start(2, 21).exit(22, 13).rest('lower-lantern', 4, 21).rest('upper-lantern', 12, 17)
      .elevator('ridge-elevator', 5, 22, 18);
    for (const x of [9, 14, 15, 18, 19]) r.spike(`ridge-spike-${x}`, x, 21);
  });

stage('prism-observatory', '2-3 · Prism Observatory', 36, 20,
  'Turn a mirror toward its receiver and watch the light form the bridge in front of you.', [
    "Stand on the gold mark beside the light source. Hold a comfortable playing grip while phone rotation calibrates. Watch the yellow hint for readiness; tap it if access is needed.",
    "Rotate gently left from that grip and aim the reflected beam at the receiver on the far bank. A full phone turn can sweep the beam around the scene. This is a relative turn from your starting grip, not a compass bearing.",
    "Hold the light on the receiver until all bridge sections unfold and lock. The bridge stays open when phone input stops. Walk across the eight-cell bridge and touch the far lantern.",
    "Jump over the single thorn, then jump the final short break and reach the exit.",
  ], r => {
    r.land(0, 10, 18).land(18, 13, 18).land(33, 3, 18).start(2, 17).exit(34, 17)
      .rest('prism-lantern', 7, 17).rest('crossing-lantern', 25, 17)
      .prism('observatory-prism', 10, 18, shore(7, 18), { target: -250, tolerance: 75, dwellMs: 350 }, 2)
      .spike('observatory-thorn', 27, 17);
  });

stage('chime-relay', '2-4 · Chime Relay', 40, 22,
  'Reach the sound terrace and use one brief, soft sound to open the bellows route.', [
    "Jump the low block and climb the shallow steps to the sound lantern. Stand on its gold mark. If microphone access is needed, tap the yellow hint and allow it; then stay quiet for two seconds while the background is measured. The game keeps running.",
    "Make a soft, steady sound and watch the paper bellows expand. Once full, it locks and opens the door directly in the world. Microphone capture stops automatically; the door stays open without more sound.",
    "Touch the relay lantern before the short gap, jump to the far shore and touch the landing lantern. Jump over the single thorn to the exit. A fall restores the latest lantern with its saved mechanism state.",
  ], r => {
    r.land(0, 28, 20).land(12, 15, 19).land(15, 10, 18).land(30, 10, 20).rect(5, 19, 1, 1)
      .start(2, 19).exit(38, 19).rest('direction-lantern', 7, 19).rest('sound-lantern', 16, 17)
      .rest('relay-lantern', 25, 18).rest('landing-lantern', 31, 19)
      .item('chime-bellows', 'echoBellows', 18, 17, {
        activation: shore(17, 18), parameters: { threshold: 120, chargeMs: 250, latch: true },
      }).item('chime-door', 'gate', 23, 12, { height: 6 }).link('chime-bellows', 'chime-door', 'open')
      .spike('home-spike', 35, 19);
  });

stage('wind-and-colour', '4-1 · Colour and Lift', 36, 26,
  'Match a colour to release the elevator, then ride up and cross the ridge.', [
    "Stand on the gold mark at the first lantern. Tap the yellow hint if camera access is needed, then point the rear camera at a clear green object. Hold until the target ring locks and the door opens in the running world.",
    "Pass the opened colour door and touch the lift lantern. Walk onto the elevator; the completed colour now enables its control.",
    "Onboard, hold a comfortable grip while phone tilt calibrates. When the yellow hint shows ready input, centre briefly, then tilt forward to rise. The upper floor catches the elevator automatically.",
    "From the right edge of the stopped elevator, jump onto the ridge and its lantern. Use normal held jumps across the last two shallow gaps to the exit. Falling after the ridge restores the colour and elevator state saved at that lantern.",
  ], r => {
    r.land(0, 24, 24).land(19, 5, 20).land(25, 5, 18).land(31, 5, 16)
      .start(2, 23).exit(34, 15).rest('colour-lantern', 3, 23).rest('lift-lantern', 12, 23).rest('ridge-lantern', 21, 19)
      .item('colour-lock', 'colourLens', 5, 23, {
        activation: shore(4, 24), parameters: { target: 330, tolerance: 90, minSaturation: 300, dwellMs: 400, latch: true },
      }).item('colour-door', 'gate', 9, 18, { height: 6 })
      .elevator('coloured-elevator', 13, 24, 20)
      .link('colour-lock', 'colour-door', 'open').link('colour-lock', 'coloured-elevator');
  });

stage('needle-walk', '4-2 · Needle Walk', 40, 20,
  'Reflect light to form a permanent bridge, then steady the separate timed paper crossing.', [
    "Stand on the gold mark at the prism lantern on the starting shore. Hold a comfortable playing grip while phone rotation calibrates; tap the yellow hint if access is needed. Once ready, rotate right until the reflected light reaches the receiver.",
    "Hold the light until every section of the prism bridge forms and locks. The bridge remains open after input stops. Walk across and touch the bridge lantern.",
    "The separate steady bridge is now enabled. Stand on its gold mark and wait for ready input, then hold the phone still for the 0.6-second charge. Watch the paper sections form in the world.",
    "This second bridge has a 3.5-second hold and does not lock permanently. Cross promptly and touch the far lantern. If it expires before crossing, return to the gold mark and hold still to recharge.",
    "Jump the final two-cell rise and reach the exit.",
  ], r => {
    r.land(0, 8, 18).land(16, 6, 18).land(32, 8, 18).land(37, 3, 16)
      .start(2, 17).exit(38, 15).rest('prism-lantern', 5, 17).rest('bridge-lantern', 20, 17).rest('landing-lantern', 34, 17)
      .prism('needle-prism', 8, 18, shore(5, 18), { target: 300, tolerance: 65, dwellMs: 400 })
      .item('needle-bridge', 'stabilityBridge', 22, 18, {
        width: 10, activation: shore(19, 18),
        parameters: { threshold: 800, chargeMs: 600, graceMs: 250, holdMs: 3500 },
      }).link('needle-prism', 'needle-bridge');
  });

stage('resonant-isles', '4-3 · Resonant Isles', 40, 20,
  'Wake the ferry with two quiet beats, then ride it between the islands.', [
    "Stand on the gold mark at the rhythm lantern. Tap the yellow hint if microphone access is needed, then stay quiet for the two-second calibration. Make two soft beats about half a second apart. The rhythm locks, enables the ferry and stops microphone capture automatically.",
    "Walk onto the ferry at the launch edge. Hold a comfortable grip while phone tilt calibrates, centre briefly, then tilt right to leave the berth. The gold control area follows the boat.",
    "The far berth catches the ferry. Walk off onto the middle island and touch its lantern; the empty boat stays docked even if you keep tilting.",
    "Jump the short break to the higher shore, touch its lantern and jump over the single thorn to the exit. A fall before the island restores the launch lantern with the rhythm solved and the boat back at its saved berth.",
  ], r => {
    r.land(0, 12, 18).land(22, 6, 18).land(30, 10, 16)
      .start(2, 17).exit(38, 15).rest('rhythm-lantern', 7, 17).rest('rail-lantern', 11, 17)
      .rest('island-lantern', 24, 17).rest('home-lantern', 32, 15)
      .item('island-rhythm', 'rhythmLock', 8, 17, {
        activation: shore(7, 18), parameters: { beats: 2, intervalMs: 500, toleranceMs: 200, latch: true },
      }).ferry('island-ferry', 12, 18, 19).link('island-rhythm', 'island-ferry').spike('island-thorn', 34, 15);
  });

stage('homeward-light', '4-4 · Homeward Light', 74, 26,
  'Ride the lift, reflect light, keep a rhythm and borrow colour through the final terraces.', [
    "Walk onto the starting elevator. Hold a comfortable grip while phone tilt calibrates; tap the yellow hint if access is needed. Once ready, centre briefly, then tilt forward to rise. The upper floor catches the elevator.",
    "Jump right from its stopped deck onto the prism terrace and touch the lantern. Stand on the gold mark and hold your grip steady for calibration. Rotate right until the beam reaches the receiver and hold until all bridge sections unfold and lock.",
    "The prism bridge stays open after input stops. Cross it, touch the next lantern and continue to the gold listening mark.",
    "Tap the yellow hint if microphone access is needed. Stay quiet for two seconds, then make two soft beats about half a second apart. The rhythm locks and opens its door directly in the world. Capture stops automatically; pass the door and jump onto the colour terrace.",
    "Stand on the gold colour mark, tap the hint if camera access is needed and point the rear camera at a clear blue object. Hold until the lens locks, then pass the colour door and touch the harbour lantern.",
    "Jump the last break to the higher landing, then jump over the thorn and walk into the exit. Later lanterns retain earlier completed actions. Retry resets the room.",
  ], r => {
    r.land(0, 65, 24).land(10, 55, 20).land(49, 16, 18).land(67, 7, 16)
      .rect(16, 18, 8, 8, 'empty')
      .start(2, 23).exit(71, 15).rest('wind-lantern', 4, 23).rest('prism-lantern', 14, 19)
      .rest('crossing-lantern', 25, 19).rest('rhythm-lantern', 37, 19).rest('colour-lantern', 50, 17).rest('harbour-lantern', 63, 17)
      .elevator('home-elevator', 5, 24, 20)
      .prism('home-prism', 16, 20, shore(13, 20), { target: 300, tolerance: 75, dwellMs: 400 })
      .item('home-rhythm', 'rhythmLock', 39, 19, {
        activation: shore(38, 20), parameters: { beats: 2, intervalMs: 500, toleranceMs: 200, latch: true },
      }).item('rhythm-door', 'gate', 44, 14, { height: 6 })
      .item('home-colour', 'colourLens', 52, 17, {
        activation: shore(51, 18), parameters: { target: 650, tolerance: 90, minSaturation: 300, dwellMs: 400, latch: true },
      }).item('colour-door', 'gate', 57, 12, { height: 6 })
      .link('home-prism', 'home-rhythm').link('home-rhythm', 'rhythm-door', 'open')
      .link('home-rhythm', 'home-colour').link('home-colour', 'colour-door', 'open').spike('harbour-spike', 69, 15);
  });

// Existing background marks are retained as authoring data below; no asset is
// replaced by this map migration. These cells are decorative, never colliders.
const decorations = {"sway-channel":{"back":[],"front":[]},"windridge-walk":{"back":[],"front":[]},"prism-observatory":{"back":[[3,8,"cloud"],[23,8,"cloud"],[28,9,"star"],[7,10,"cloud"],[16,10,"star"],[12,11,"star"],[31,11,"cloud"],[10,12,"star"],[20,12,"star"],[11,13,"gear"],[34,13,"star"],[20,15,"gear"]],"front":[]},"chime-relay":{"back":[[12,8,"cloud"],[3,10,"cloud"],[24,10,"cloud"],[15,11,"star"],[29,12,"star"],[7,13,"star"],[33,13,"cloud"],[21,14,"fan"],[18,15,"fan"],[38,15,"star"],[26,16,"fan"],[8,17,"fan"]],"front":[]},"wind-and-colour":{"back":[[29,9,"cloud"],[18,10,"cloud"],[8,11,"cloud"],[34,12,"star"],[3,13,"star"],[26,14,"star"],[16,16,"fan"],[21,16,"fan"],[12,17,"fan"],[5,20,"fan"]],"front":[]},"needle-walk":{"back":[[15,6,"cloud"],[3,7,"cloud"],[33,7,"cloud"],[9,9,"star"],[18,9,"star"],[38,11,"star"],[29,13,"star"],[5,14,"gear"],[13,14,"gear"],[24,14,"star"],[21,15,"gear"]],"front":[]},"resonant-isles":{"back":[[32,6,"cloud"],[10,7,"cloud"],[21,8,"cloud"],[4,9,"star"],[28,9,"star"],[16,10,"star"],[38,12,"star"],[33,13,"fan"],[8,14,"fan"],[11,15,"fan"],[24,15,"fan"]],"front":[]},"homeward-light":{"back":[[70,6,"cloud"],[31,8,"cloud"],[63,8,"cloud"],[17,9,"cloud"],[25,10,"star"],[46,10,"cloud"],[3,11,"cloud"],[11,11,"star"],[36,12,"star"],[59,12,"star"],[71,12,"star"],[27,14,"gear"],[52,14,"star"],[8,16,"fan"],[13,16,"gear"],[39,16,"fan"],[42,17,"fan"],[4,20,"fan"]],"front":[]}};

for (const { room, summary, briefing } of rooms) {
  const document = room.document;
  for (const [layer, points] of Object.entries(decorations[room.id] ?? {})) {
    for (const [x, y, kind] of points) document.decorations[layer][y * document.dimensions.width + x] = kind;
  }
  parseLevelV2(document, 'playable');
  const entry = manifest.levels.find(level => level.id === room.id);
  if (!entry) throw new Error(`Missing stage ${room.id}`);
  entry.title = document.title; entry.summary = summary; entry.briefing = briefing;
  entry.contentHash = await canonicalHash(document);
  const file = `${directory}${entry.asset}`;
  const bytes = `${JSON.stringify(document, null, 2)}\n`;
  if (check) {
    if (readFileSync(file, 'utf8') !== bytes) throw new Error(`${room.id}: generated map drift`);
  } else writeFileSync(file, bytes);
  console.log(`${room.id}: ${entry.contentHash}`);
}
const manifestBytes = `${JSON.stringify(manifest, null, 2)}\n`;
if (check) {
  if (readFileSync(manifestPath, 'utf8') !== manifestBytes) throw new Error('Campaign manifest drift');
} else writeFileSync(manifestPath, manifestBytes);
