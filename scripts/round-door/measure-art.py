"""Read-only pixel measurement; produces metadata, never modifies PNG pixels."""
from pathlib import Path
import json, hashlib, sys
from PIL import Image
root=Path(__file__).resolve().parents[2]
pack=root/'art/round-door-journey/production'
target=pack/'measurements.json'
previous=json.loads(target.read_text()) if target.exists() else {}
def reference_hash(row, ref):
    """Resolve relocated local references without changing historical provenance."""
    original=Path(ref)
    path=original if original.is_absolute() else root/original
    try:
        relative=path.relative_to(root)
    except ValueError:
        recorded=previous.get(row['id'],{}).get('referenceHashes',{})
        matches=[name for name in recorded if Path(name).name==original.name]
        assert len(matches)==1, (row['id'], 'Unresolved relocated reference', ref)
        relative=Path(matches[0]);path=root/relative
        expected=recorded[str(relative)]
        assert hashlib.sha256(path.read_bytes()).hexdigest()==expected, (row['id'],ref)
        if original.exists():
            assert hashlib.sha256(original.read_bytes()).hexdigest()==expected, (row['id'],ref)
    return str(relative),hashlib.sha256(path.read_bytes()).hexdigest()
measure={}
for row in json.loads((pack/'sources.json').read_text()):
    p=pack/'masters'/row['file']
    im=Image.open(p); im.load()
    h=lambda b:hashlib.sha256(b).hexdigest()
    if Path(row['source']).exists():
        assert h(p.read_bytes())==h(Path(row['source']).read_bytes()), row['id']
    if row['transparent_background']:
        assert im.mode=='RGBA' and im.getextrema()[-1][0]==0, row['id']
    cols=3 if row['id'] in ['terrain-props-v1','portal-feast-v1','flame-frames-v1','gollum-v2'] else 4
    rows=2
    if row['id'] in ['hobbiton-day-v1','hobbiton-night-v1','mordor-distance-v1','gandalf-cast-v1']: cols=rows=1
    if 'grid' in row: cols,rows=row['grid']
    cells=[]
    for i in range(cols*rows):
        x=i%cols*im.width//cols
        y=i//cols*im.height//rows
        w=im.width//cols;ht=im.height//rows
        if row['id']=='hero-gifts-v1': y=0 if i<4 else 560;ht=560 if i<4 else im.height-560
        if 'cells' in row: x,y,w,ht=row['cells'][i]
        box=(x,y,x+w,y+ht)
        alpha=im.getchannel('A').crop(box) if im.mode=='RGBA' else Image.new('L',(w,ht),255)
        bounds=alpha.point(lambda a:255 if a>100 else 0).getbbox()
        assert bounds, (row['id'],i)
        cells.append({'rect':[x,y,w,ht],'inkBounds':list(bounds),'feet':bounds[3],'height':bounds[3]-bounds[1],'pivot':(bounds[0]+bounds[2])/2})
    measure[row['id']]={'width':im.width,'height':im.height,'sha256':h(p.read_bytes()),'promptSha256':h((pack/row['prompt']).read_bytes()),'referenceHashes':dict(reference_hash(row,ref) for ref in row['references']),'cells':cells}
text=json.dumps(measure,indent=2)+'\n'
if '--check' in sys.argv: assert target.read_text()==text, 'Stale art measurements'
else: target.write_text(text)
print(f'Validated {len(measure)} unchanged masters and all reference hashes; metadata only.')
