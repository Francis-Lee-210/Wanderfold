// Historical 2026-09 mechanism review, translated into English.
// Preserve original IDs, examples and selections; this is not the current campaign catalogue.
window.SWAYBOUND_MECHANISMS = [
  {
    "id": "M01",
    "kind": "railPlatform",
    "name": "Tilt rail platform",
    "group": "motion",
    "source": "Accelerometer · left/right tilt",
    "action": "Tilt to position the platform for a jump; centre to stop.",
    "effect": "The platform follows a horizontal rail and carries a standing traveller.",
    "states": [
      "At the starting point",
      "Moving along the rail",
      "Stopped at a new position"
    ],
    "note": "Continuous control: stopping input retains position, without a permanent solved lock.",
    "levels": [
      "1-2 · Sway Channel",
      "4-3 · Resonant Isles"
    ],
    "availability": "Historical main campaign",
    "review": {
      "observation": "The platform moves, but the thin rail and small arrow do not clearly suggest tilt control.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Rack-rail trolley",
          "description": "Add wheels, a toothed rail and moving needle; tilt turns the wheels, centring applies the brake.",
          "tradeoff": "Reuse the rail; add a few moving parts"
        },
        {
          "id": "B",
          "title": "Sway ferry",
          "description": "Use an origami ferry whose hull/tiller turn with tilt, with clear docking recesses on both shores.",
          "tradeoff": "Clear crossing purpose; best suited to water"
        }
      ]
    }
  },
  {
    "id": "M02",
    "kind": "windField",
    "name": "Paper wind field",
    "group": "motion",
    "source": "Accelerometer · forward/back tilt; microphone level can also bind",
    "action": "Change tilt direction/amount, observe the wind, then jump with it.",
    "effect": "The field pushes the traveller sideways or upward; arrows show direction.",
    "states": [
      "No wind",
      "Blowing right",
      "Blowing left"
    ],
    "note": "Wind needs continuous input; a station-retained sample can last three seconds before fading.",
    "levels": [
      "1-3 · Windridge Walk",
      "4-1 · Wind and Colour",
      "4-4 · Homeward Light"
    ],
    "availability": "Historical main campaign",
    "review": {
      "observation": "A box and arrows show the field, but not where the wind originates.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Directional vent",
          "description": "Add pivoting louvres at the field edge; blades follow tilt and long paper ribbons show strength.",
          "tradeoff": "Tile-based vent; preserve the field"
        },
        {
          "id": "B",
          "title": "Bellows nozzle",
          "description": "Connect paper bellows to the field; input expands them and blows paper flecks through a nozzle to carry the traveller.",
          "tradeoff": "Fits voice and tilt; needs more space"
        }
      ]
    }
  },
  {
    "id": "M03",
    "kind": "stabilityBridge",
    "name": "Steady light bridge",
    "group": "motion",
    "source": "Accelerometer + gyroscope · hold steady",
    "action": "Hold the phone steady as paper unfolds, then cross in time.",
    "effect": "Hanging folds open into a temporary supporting bridge when charged.",
    "states": [
      "Paper hanging",
      "Unfolding while steady",
      "Timed bridge formed"
    ],
    "note": "The bridge expires; historical defaults were 1.8 seconds to charge and eight seconds to hold.",
    "levels": [
      "4-2 · Needle Walk"
    ],
    "availability": "Historical main campaign",
    "review": {
      "observation": "Charge is visible, but beginners may misjudge how long the completed bridge remains safe.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Steady assembly bridge",
          "description": "Paper tiles assemble one by one, then both shore clasps lock so the player can cross after releasing input.",
          "tradeoff": "Reuse bridge tiles; remove this crossing countdown"
        },
        {
          "id": "B",
          "title": "Timed paper-ribbon bridge",
          "description": "Retain the timer, count down lit cells and add flashing/retraction sound near expiry.",
          "tradeoff": "Suitable for later challenges; retains time pressure"
        }
      ]
    }
  },
  {
    "id": "M04",
    "kind": "foldingBridge",
    "name": "Hinged folding bridge",
    "group": "motion",
    "source": "Accelerometer · tilt toward the indicated side",
    "action": "Tilt toward the requested side to lower the upright board, then hold briefly.",
    "effect": "The board pivots down; holding it flat lights the hinge and enables support.",
    "states": [
      "Board upright",
      "Board lowering",
      "Flat and locked"
    ],
    "note": "Release after locking; an unlocked board does not support the player.",
    "levels": [
      "1-4 · Folding Crossing"
    ],
    "availability": "Historical main campaign",
    "review": {
      "observation": "Lowering is understandable, but the hinge stop and lock moment could be clearer.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Large-clasp folding bridge",
          "description": "Keep one board, enlarge hinge/far-bank socket, drop a bolt and lightly bounce the board on lock.",
          "tradeoff": "Reuse collision/maps; smallest change"
        },
        {
          "id": "B",
          "title": "Two-wing folding bridge",
          "description": "Put half a bridge on each bank; tilt lowers both to meet and lock centrally.",
          "tradeoff": "Reusable modules; synchronised end animations"
        }
      ]
    }
  },
  {
    "id": "M05",
    "kind": "compassBridge",
    "name": "Compass-disc bridge",
    "group": "direction",
    "source": "Magnetometer + accelerometer · horizontal heading turn",
    "action": "Point toward the marked bearing and hold inside the gold sector for about one second.",
    "effect": "The central board rotates, the progress ring fills on alignment and both clasps close.",
    "states": [
      "Not aligned",
      "Turning and aligning",
      "Locked crossing"
    ],
    "note": "Default tolerance is ±30 degrees; turning away or stopping after lock does not retract it.",
    "levels": [
      "2-1 · North Garden"
    ],
    "availability": "Historical main campaign",
    "review": {
      "observation": "Disc and board already connect causally, but target bearing and supporting surface need emphasis.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Shore bearing flag",
          "description": "Keep fixed cardinal letters; add a matching target flag and larger sockets/clasps, lighting the deck on closure.",
          "tradeoff": "Keep accepted disc bridge; no extra mechanism"
        },
        {
          "id": "B",
          "title": "Extending compass bridge",
          "description": "Keep a short central board; target alignment/hold extends both sides to the banks and locks bolts.",
          "tradeoff": "Reuse extending bridge; new deck animation"
        }
      ]
    }
  },
  {
    "id": "M06",
    "kind": "resonanceSwitch",
    "name": "Resonance switch",
    "group": "motion",
    "source": "Accelerometer · one gentle shake",
    "action": "Shake once and observe the pulse and connected gate.",
    "effect": "One pulse toggles the example gate.",
    "states": [
      "Waiting for shake",
      "Pulse triggered",
      "Gate toggled"
    ],
    "note": "Another shake closes the example gate; the switch does not stay permanently lit.",
    "levels": [],
    "availability": "Workshop component · no stage at this revision",
    "review": {
      "observation": "A small pulsing disc does not explain why shaking changes a separate gate.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Hammer-release bridge",
          "description": "A paper hammer strikes a ratchet to release an upright board, all inside one assembly.",
          "tradeoff": "Reuse folding bridge; add strike animation"
        },
        {
          "id": "B",
          "title": "Resonance steps",
          "description": "A paper wave travels through the ground and raises nearby blocks into locked steps.",
          "tradeoff": "Grid-editable steps; new rising blocks"
        }
      ]
    }
  },
  {
    "id": "M07",
    "kind": "prismWheel",
    "name": "Prism wheel",
    "group": "direction",
    "source": "Gyroscope + accelerometer · rotation relative to calibration",
    "action": "Start from a comfortable grip, turn the needle toward the gold mark and hold.",
    "effect": "The prism turns, its ring fills and the connected gate opens.",
    "states": [
      "Waiting for rotation",
      "Holding alignment",
      "Prism lit"
    ],
    "note": "This compares relative rotation, not real cardinal directions.",
    "levels": [
      "2-3 · Prism Observatory",
      "4-2 · Needle Walk",
      "4-4 · Homeward Light"
    ],
    "availability": "Historical main campaign",
    "review": {
      "observation": "The wheel turns without a visible light path, making prism/mark/gate relationships abstract.",
      "recommendation": "B",
      "options": [
        {
          "id": "A",
          "title": "Reflected-light bridge",
          "description": "A visible reflected beam reaches a receiver, unfolding and locking the bridge below it.",
          "tradeoff": "Intuitive light path; one reflection and receiver"
        },
        {
          "id": "B",
          "title": "Geared flip bridge",
          "description": "Wheel teeth drive adjacent flaps; the gold stop aligns/locks them into a deck.",
          "tradeoff": "Reuse wheel/folding bridge; no light system"
        }
      ]
    }
  },
  {
    "id": "M08",
    "kind": "compassBeacon",
    "name": "Compass beacon",
    "group": "direction",
    "source": "Magnetometer + accelerometer · target bearing",
    "action": "Turn toward the top letter, move the needle into the gold arc and hold.",
    "effect": "The ring fills, beacon lights and linked gate opens.",
    "states": [
      "Beacon off",
      "Holding heading",
      "Beacon lit / gate open"
    ],
    "note": "Historical later stages used this small-compass/linked-gate combination; compare M05.",
    "levels": [
      "2-2 · Three Bearings",
      "2-3 · Prism Observatory",
      "2-4 · Chime Relay",
      "4-2 · Needle Walk",
      "4-4 · Homeward Light"
    ],
    "availability": "Historical main campaign",
    "review": {
      "observation": "Players still need text to explain why a lit compass opens a tall distant gate.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Consolidate into disc bridge",
          "description": "Use M05 for later heading puzzles with different target bearings, reducing duplicate devices.",
          "tradeoff": "Reuse disc; older maps need space"
        },
        {
          "id": "B",
          "title": "Bearing rack lift",
          "description": "Mount the small compass on a rack platform; alignment raises it to the bank and locks it.",
          "tradeoff": "Compact; new rack linkage animation"
        }
      ]
    }
  },
  {
    "id": "M09",
    "kind": "echoBellows",
    "name": "Echo bellows",
    "group": "audio",
    "source": "Microphone · sustained gentle sound",
    "action": "Make a soft steady sound to inflate the bellows.",
    "effect": "The paper bellows expand, light when full and open the linked gate.",
    "states": [
      "Collapsed",
      "Inflating",
      "Full"
    ],
    "note": "Measures loudness, not singing accuracy.",
    "levels": [
      "2-4 · Chime Relay",
      "3-2 · Quiet Gallery"
    ],
    "availability": "Historical main campaign",
    "review": {
      "observation": "Inflation is visible but the outcome occurs at a separate gate rather than the bellows.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Bellows lift",
          "description": "Use two-cell-wide load-bearing bellows; voice raises the top deck and a clasp locks when full.",
          "tradeoff": "Input/result together; reuse lift"
        },
        {
          "id": "B",
          "title": "Bellows fan bridge",
          "description": "A short pipe links bellows to an origami fan bridge; sustained sound unfolds sections that lock when complete.",
          "tradeoff": "Airflow theme; pipe and fan bridge needed"
        }
      ]
    }
  },
  {
    "id": "M10",
    "kind": "rhythmLock",
    "name": "Rhythm lock",
    "group": "audio",
    "source": "Microphone · spaced gentle taps or short sounds",
    "action": "Make short sounds at the requested intervals to light successive teeth.",
    "effect": "Each beat lights a tooth; completing the row unlocks a gate/platform.",
    "states": [
      "Waiting for first beat",
      "Some beats complete",
      "Rhythm complete"
    ],
    "note": "Long or incorrect intervals reset progress; historical defaults were three beats 0.6 seconds apart.",
    "levels": [
      "3-1 · Echo Workshop",
      "3-4 · Shadow Theatre",
      "4-3 · Resonant Isles",
      "4-4 · Homeward Light"
    ],
    "availability": "Historical main campaign",
    "review": {
      "observation": "The small timer and remote gate do not clearly communicate the next beat.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Beat staircase",
          "description": "Each correct beat raises and locks one step; the next step visibly gathers tension first.",
          "tradeoff": "Grid combinations; per-beat step states"
        },
        {
          "id": "B",
          "title": "Paper-drum drawbridge",
          "description": "A pendulum on the drum demonstrates rhythm; each correct beat releases a knot until the whole bridge lowers.",
          "tradeoff": "Reuse folding bridge; cues concentrated at drum"
        }
      ]
    }
  },
  {
    "id": "M11",
    "kind": "pitchBloom",
    "name": "Pitch bloom",
    "group": "audio",
    "source": "Microphone · calibrated relative pitch",
    "action": "Hum steadily for half a second to establish a reference, then match and hold the target range.",
    "effect": "Matching relative pitch opens petals; the lit centre opens the linked gate.",
    "states": [
      "Closed",
      "Matching pitch",
      "Open"
    ],
    "note": "The existing flower mainly shows progress, without a clear high/low guide.",
    "levels": [],
    "availability": "Workshop component · no stage at this revision",
    "review": {
      "observation": "Success progress does not tell players whether their pitch is too high or low.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Telescoping flower stem",
          "description": "After calibration, higher/lower pitch moves a platform up/down; matching a target scale locks a foothold.",
          "tradeoff": "Clear pitch direction; reuse lift"
        },
        {
          "id": "B",
          "title": "High/low flowers",
          "description": "Two flowers show targets; a pitch-following light moves between them and opens the target into a platform.",
          "tradeoff": "Variable targets; two explicit positions"
        }
      ]
    }
  },
  {
    "id": "M12",
    "kind": "colourLens",
    "name": "Colour lens",
    "group": "camera",
    "source": "Camera · aim at target colour",
    "action": "Show a vivid colour matching the lens ring and hold briefly.",
    "effect": "The centre shows sampled colour; a match fills the ring and opens the linked gate.",
    "states": [
      "Waiting for colour",
      "Matching",
      "Colour locked"
    ],
    "note": "Colour matching is separate from M13 brightness.",
    "levels": [
      "3-3 · Colour Garden",
      "4-1 · Wind and Colour",
      "4-4 · Homeward Light"
    ],
    "availability": "Historical main campaign",
    "review": {
      "observation": "The colour changes, but lacks a direct connection to the separate gate opening.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Colour-fill tiles",
          "description": "Draw target-colour tile outlines in the gap; matching camera input colours/fills them into a path.",
          "tradeoff": "Reuse grid tiles; colour/bridge states needed"
        },
        {
          "id": "B",
          "title": "Colour flower bridge",
          "description": "A large target ring surrounds the live sampled centre; matching unfolds petals supporting a short bridge.",
          "tradeoff": "Reuse petals; may resemble other flowers"
        }
      ]
    }
  },
  {
    "id": "M13",
    "kind": "shadowGate",
    "name": "Shadow shutter",
    "group": "camera",
    "source": "Camera · darken the image",
    "action": "Darken the camera view and hold until the outer ring fills.",
    "effect": "The aperture shrinks with darkness; a successful hold opens the linked gate.",
    "states": [
      "Inactive",
      "Holding darkness",
      "Shadow locked"
    ],
    "note": "The circular device senses light; a separate paper gate blocks the traveller.",
    "levels": [
      "3-4 · Shadow Theatre"
    ],
    "availability": "Historical main campaign",
    "review": {
      "observation": "The detector looks like a gate although the actual obstacle is elsewhere.",
      "recommendation": "B",
      "options": [
        {
          "id": "A",
          "title": "Solid-shadow bridge",
          "description": "Translucent shadow tiles become solid one by one when the camera darkens, then lock after a hold.",
          "tradeoff": "Reuse bridge tiles; explicit solid/ghost boundary"
        },
        {
          "id": "B",
          "title": "Blackout roller curtain",
          "description": "Combine sensor and gate into a light-window curtain that rolls up in sections and locks.",
          "tradeoff": "Detector becomes obstacle; reuse roller-gate frame"
        }
      ]
    }
  },
  {
    "id": "M14",
    "kind": "quietCrystal",
    "name": "Quiet crystal",
    "group": "audio",
    "source": "Microphone · measured quiet",
    "action": "Reduce surrounding sound and stay quiet to grow the crystal.",
    "effect": "The crystal grows with quiet duration and opens the linked gate when lit.",
    "states": [
      "Not grown",
      "Growing in quiet",
      "Fully lit"
    ],
    "note": "Requires usable quiet readings; turning off the microphone is not quiet input.",
    "levels": [
      "3-2 · Quiet Gallery"
    ],
    "availability": "Historical main campaign",
    "review": {
      "observation": "The tiny crystal does not show how its growth helps the traveller reach a destination.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Crystal staircase",
          "description": "Quiet grows successive crystal steps; noise retracts unfinished growth, completion fixes them.",
          "tradeoff": "Reuse rising blocks; editable step shapes"
        },
        {
          "id": "B",
          "title": "Quiet drawbridge",
          "description": "Noise shakes ropes/lifts boards; quiet lowers them sequentially and a short hold locks the deck.",
          "tradeoff": "Reuse boards; direct sound-level relationship"
        }
      ]
    }
  },
  {
    "id": "M15",
    "kind": "proximityWard",
    "name": "Uncover ward",
    "group": "device",
    "source": "Proximity sensor · cover then uncover",
    "action": "Briefly cover then uncover the proximity sensor and cross spikes during protection.",
    "effect": "Shield icon lights and ring counts remaining protection; spikes are safe while active.",
    "states": [
      "Inactive",
      "Shield opened",
      "Protection counting down"
    ],
    "note": "Timed rather than permanent; historical default eight seconds.",
    "levels": [
      "Lab · Uncover Ward"
    ],
    "availability": "Historical device lab",
    "review": {
      "observation": "The small pedestal icon shows time but the traveller lacks a visible shield.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Carried paper armour",
          "description": "Paper shields fly to the traveller; surrounding pieces extinguish sequentially and flash near expiry.",
          "tradeoff": "Keep gameplay; add player shield art"
        },
        {
          "id": "B",
          "title": "Spike-cover carpet",
          "description": "A scroll covers spikes with paper, then retracts by cells so remaining safe route is visible.",
          "tradeoff": "Clear local route; spike-cover state needed"
        }
      ]
    }
  },
  {
    "id": "M16",
    "kind": "ambientBloom",
    "name": "Ambient-light bloom",
    "group": "device",
    "source": "Ambient-light sensor · ordinary bright surroundings",
    "action": "Expose the sensor to brighter ambient light and hold until petals open.",
    "effect": "Eight petals follow the hold; the lit centre opens the linked gate.",
    "states": [
      "Closed",
      "Holding light",
      "Open"
    ],
    "note": "Historical iOS equivalent slider was used when public ambient light was unavailable; camera brightness is a separate source.",
    "levels": [
      "Lab · Ambient Greenhouse"
    ],
    "availability": "Historical device lab",
    "review": {
      "observation": "It resembles pitch bloom except for petal count and lacks ambient-light cues.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Light-seeking leaf platform",
          "description": "Add sun/window cues; brighter light levels a large leaf that locks as a platform after a hold.",
          "tradeoff": "Reuse flip platform; distinct from pitch flower"
        },
        {
          "id": "B",
          "title": "Sunlit paper greenhouse",
          "description": "Replace the small flower with a two/three-cell greenhouse whose bright-light roof unfolds and locks as an upper platform.",
          "tradeoff": "Clear building purpose; larger footprint"
        }
      ]
    }
  },
  {
    "id": "M17",
    "kind": "pressureLift",
    "name": "Pressure island",
    "group": "device",
    "source": "Barometer · sample first, then adjust ballast",
    "action": "Take a stable environment sample, reduce ballast to rise and balance to stop.",
    "effect": "The island travels vertically and becomes a stable launch point toward the high bank.",
    "states": [
      "At starting point",
      "Rising with ballast adjustment",
      "Stable"
    ],
    "note": "Small phone lifts do not control altitude; ballast is touch-controlled after sampling.",
    "levels": [
      "Lab · Pressure Lighthouse"
    ],
    "availability": "Historical device lab",
    "review": {
      "observation": "A small symbol does not connect pressure sample, ballast and movement direction.",
      "recommendation": "B",
      "options": [
        {
          "id": "A",
          "title": "Airbag ballast platform",
          "description": "Show the fixed sample in a transparent airbag and drag a visible weight to align the platform with shore marks.",
          "tradeoff": "Clear pressure theme; airbag/weight visuals"
        },
        {
          "id": "B",
          "title": "Balance lift",
          "description": "The sample sets one fixed weight; adjustable ballast opposite drives the platform by imbalance and stops when balanced.",
          "tradeoff": "Reuse lift; scales need extra width"
        }
      ]
    }
  },
  {
    "id": "M18",
    "kind": "regionStar",
    "name": "Regional star map",
    "group": "device",
    "source": "Location · optional coarse sample or manual map",
    "action": "Choose a chart or generate it from one optional coarse location sample.",
    "effect": "The constellation changes, lights when selected and opens the linked gate.",
    "states": [
      "Default chart unselected",
      "New chart selected",
      "Route stays open"
    ],
    "note": "Any valid chart works; no specific travel destination or charging process.",
    "levels": [
      "Lab · Region Star Map"
    ],
    "availability": "Historical device lab",
    "review": {
      "observation": "Every valid sample opens the same gate, leaving the choice without clear meaning.",
      "recommendation": "B",
      "options": [
        {
          "id": "A",
          "title": "Constellation path",
          "description": "Select a small preset constellation set; stars fill fixed slots into visually different but equally passable bridges.",
          "tradeoff": "Equal difficulty; a few preset patterns"
        },
        {
          "id": "B",
          "title": "Star-map collection stand",
          "description": "Use optional location to create a paper chart for a journal instead of blocking the main path with arbitrary input.",
          "tradeoff": "Clear purpose; small collection UI"
        }
      ]
    }
  },
  {
    "id": "M19",
    "kind": "gate",
    "name": "Linked paper gate",
    "group": "link",
    "source": "Mechanism link · open/toggle signal",
    "action": "Complete the linked mechanism and follow its connection to the gate.",
    "effect": "The blocking sheet becomes a top roll and two ropes, leaving a passage.",
    "states": [
      "Closed",
      "Opening signal received",
      "Open"
    ],
    "note": "No sensor in the gate itself; the old state switched directly without frame-by-frame rolling.",
    "levels": [
      "2-2 · Three Bearings",
      "2-3 · Prism Observatory",
      "2-4 · Chime Relay",
      "3-1 · Echo Workshop",
      "3-2 · Quiet Gallery",
      "3-3 · Colour Garden",
      "3-4 · Shadow Theatre",
      "4-1 · Wind and Colour",
      "4-2 · Needle Walk",
      "4-4 · Homeward Light",
      "Lab · Uncover Ward",
      "Lab · Ambient Greenhouse",
      "Lab · Region Star Map"
    ],
    "availability": "Historical campaign and labs",
    "review": {
      "observation": "A tall remaining frame/top roll may look like another unsolved mechanism.",
      "recommendation": "A",
      "options": [
        {
          "id": "A",
          "title": "Mechanism as the route",
          "description": "Replace most gates with their mechanism's platform, leaf or deck, placed as a complete editor assembly.",
          "tradeoff": "Fewer duplicate tall gates; rearrange some maps"
        },
        {
          "id": "B",
          "title": "Winch roller gate",
          "description": "Where blocking is necessary, use a solid low frame and curtain pulled up section-by-section by visible rope/winch.",
          "tradeoff": "Retain links; separate opening animation"
        }
      ]
    }
  }
];
