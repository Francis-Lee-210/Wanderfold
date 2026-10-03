#!/usr/bin/env python3
"""Copy approved PNG pixels unchanged and emit reproducible story metadata."""
import hashlib
import json
from pathlib import Path
import struct
import sys

ROOT = Path(__file__).resolve().parents[2]
CONCEPT = ROOT / 'art/story-cg/concepts/2026-10-03/phone'
PRODUCTION = ROOT / 'art/story-cg/production'
RUNTIME = ROOT / 'apps/mobile/assets/art/story-cg'
CHECK = '--check' in sys.argv
PANELS = json.loads((CONCEPT / 'manifest.json').read_text())['panels']
SOURCES = {p['id']: CONCEPT / p['image'] for p in PANELS}
SOURCES.update({
 's04-cyan-02-light': PRODUCTION / 'masters/cg03/cg03-light-v3.png',
 's04-white-02-snowflake': PRODUCTION / 'masters/cg04/cg04-snowflake-v3.png',
 's01-03-lecture': PRODUCTION / 'masters/cg01/cg01-lecture-v1.png',
 's06-02-blank': PRODUCTION / 'masters/cg06/cg06-blank-v2.png',
})
# Bounds are authored on the complete overview, not the separate expanded shot.
FOCUS = [
 [[.01,.01,.49,.98],[.48,.01,.20,.98],[.64,.01,.35,.98]],
 [[.01,.01,.36,.98],[.29,.01,.27,.98],[.48,.01,.51,.98]],
 [[.01,.04,.17,.92],[.19,.04,.30,.59],[.50,.04,.49,.59],[.53,.65,.42,.30]],
 [[.01,.04,.24,.43],[.01,.49,.24,.47],[.26,.07,.37,.77],[.63,.19,.36,.78]],
 [[.01,.18,.34,.78],[.36,.31,.25,.64],[.64,.31,.35,.57]],
 [[.01,.29,.32,.67],[.33,.37,.27,.56],[.61,.31,.38,.55]],
 [[.01,.21,.33,.78],[.36,.26,.34,.47],[.35,.04,.49,.92],[.86,.03,.13,.94]],
 [[.01,.04,.29,.22],[.01,.28,.29,.21],[.01,.51,.29,.18],[.01,.71,.29,.26],[.31,.04,.18,.92],[.49,.12,.50,.71]],
]
TEXT = [
 'Morning in Auckland. A student walks to university, carrying another busy day on their shoulders.',
 'A takeaway coffee before class. TAP: a small cup, a familiar routine.',
 'In the lecture room, the student listens and takes notes among their classmates.',
 'Back in the dorm, assignments fill the desk. The lamp stays on long after sunset.',
 'YAAAWN. The student rubs their tired eyes, with unfinished work still waiting.',
 'Beyond the dorm window, the moon hangs above the city. What will come after all these busy days?',
 'Wandering through Auckland, the student notices a small bookshop they have never noticed before, and steps inside.',
 'The owner welcomes the student. Among the shelves and warm light, a quiet gift is waiting.',
 'The owner gives the student a picture book. On its cover, a diamond-hooded traveller stands among painted landscapes.',
 'Beside the book is a portable gouache palette. All twelve wells are empty.',
 'Back at the dorm, the student works a little longer, rubs their eyes, and decides to take a break with the new book.',
 'A thin page turns from the binding. Painted light gathers along the fold; the empty palette rests nearby.',
 'FWOOSH. Gouache colour pours into the room and carries the student and palette into the book. The familiar hood becomes the painted traveller’s hood.',
 'On a grassy hillside above the lake, the traveller looks around in wonder. The empty palette has come along. A new journey begins.',
 'After the crossing, the traveller pauses on the final shore and opens the empty palette.',
 'A small cyan light approaches and settles into the first well.',
 'The light becomes luminous cyan paint. The other eleven wells are still empty.',
 'After the ascent and sunrise, the mountaineer rests on the summit with the palette. The first cyan colour remains.',
 'A snowflake drifts into the second empty well, beside the cyan.',
 'The snowflake becomes soft, opaque white paint. Two colours remembered; ten wells still empty.',
 'After the Sky Tower panorama, the traveller opens the palette above the lights of Auckland.',
 'Every well is full. The first cyan and second white remain exactly where they began.',
 'Forest green, golden dunes, sea blue, geothermal steam, a town’s music, lakes, fjords and the deep blue of Tekapo: every place has left a colour.',
 'Beyond the city, a quiet orchard awaits. The scenic journey continues there before the next adventure.',
 'Back in the dorm, the student wakes at the desk. Was it all a dream?',
 'The picture book is open at its last two blank pages. Beside it are the fully coloured palette and the brush given by the grey-robed wizard. It was real.',
 'The student takes the brush. The first gouache strokes bring the glowworm journey onto the blank paper.',
 'Across the two pages, the snowy ascent, scenic travels and round-door adventure join into one painted story.',
 'The student sets down the brush and stretches. The finished book and colours rest on the desk.',
 'The complete left and right pages hold the journey together, including the traveller and the wizard. At the lower right: to be continued.',
]
GROUPS = [
 ('cg01-campus-days','Campus Days','comic', [(0,3,'cg01-page01-v1'),(3,6,'cg01-page02-v1')]),
 ('cg02-the-open-book','The Open Book','mixed',[(6,10,'cg02-page01-v1'),(10,14,'cg02-page02-v1')]),
 ('cg03-a-small-light','A Small Light','gouache',[(14,17,'cg03-page01-v2')]),
 ('cg04-snow-white','Snow White','gouache',[(17,20,'cg04-page01-v2')]),
 ('cg05-colours-along-the-way','Colours Along the Way','gouache',[(20,24,'cg05-page01-v1')]),
 ('cg06-your-own-story','Your Own Story','mixed',[(24,30,'cg06-page01-v1')]),
]
exports = []

def emit(path, data):
    if CHECK:
        if not path.exists() or path.read_bytes() != data:
            raise SystemExit(f'Outdated export: {path.relative_to(ROOT)}')
    else:
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_bytes(data)

def image(source, cg, name):
    data=source.read_bytes()
    assert data[:8] == b'\x89PNG\r\n\x1a\n'
    width,height=struct.unpack('>II',data[16:24])
    assert 1000 <= width <= 3840 and 600 <= height <= 2160
    target=RUNTIME/cg/(name+'.png')
    emit(target,data)
    exports.append(dict(source=str(source.relative_to(ROOT)), file=str(target.relative_to(ROOT)),
        sha256=hashlib.sha256(data).hexdigest(),width=width,height=height,operation='byte-identical copy'))
    return str(target.relative_to(ROOT/'apps/mobile'))

sequences=[]
page_index=0
for identity,title,style,groups in GROUPS:
    cg=identity[:4]
    pages=[]
    for n,(start,end,master) in enumerate(groups,1):
        page=dict(id=f'{cg}-page{n:02}',image=image(PRODUCTION/'masters'/cg/(master+'.png'),cg,f'page{n:02}'),panels=[])
        for slot,index in enumerate(range(start,end)):
            p=PANELS[index]
            # Critical content is kept inside the phone-safe central composition.
            essential=[.20,.08,.60,.84]
            if p['id'] in ('s02-03-cover','s02-04-empty-palette','s03-02-book-opens','s06-02-blank','s06-06-final'):
                essential=[.15,.10,.70,.80]
            page['panels'].append(dict(id=f'{cg}-{p["id"]}',image=image(SOURCES[p['id']],cg,p['id']),
                focus=FOCUS[page_index][slot],essential=essential,transcript=TEXT[index],
                holdMs=6000 if index==29 else 4800 if index in (8,16,19,21,25) else 3600))
        pages.append(page)
        page_index+=1
    sequences.append(dict(id=identity,title=title,style=style,revision=1,pages=pages))

def encoded(value): return (json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode()
emit(RUNTIME/'catalogue.json',encoded(dict(schemaVersion=1,sequences=sequences)))
emit(PRODUCTION/'export-manifest.json',encoded(dict(schemaVersion=1,selection='2026-10-03-production-direction',
    sourceCommit='a49b8d2a9fb37037b7e9aa5de61d008a2a3d1475',generator='Built-in image_gen',
    colour='Original generated PNG channels; no re-encoding or colour conversion',exports=exports)))
print(f'{"Checked" if CHECK else "Exported"} {len(sequences)} stories, {len(exports)} PNGs, 30 independent panel compositions.')
