"""Deterministic original synthesis; no sampled recordings or external music."""
import io, math, struct, wave, sys
from pathlib import Path
root=Path(__file__).resolve().parents[2]
rate=22050; duration=12
def render(kind):
    out=io.BytesIO(); samples=[]
    for i in range(rate*duration):
        t=i/rate
        # Frequencies complete integer cycles over the loop boundary.
        if kind=='ash':
            value=.09*math.sin(2*math.pi*55*t)+.025*math.sin(2*math.pi*82*t)
            value*=.6+.25*math.sin(2*math.pi*t/12)
            value+=.016*math.sin(2*math.pi*173*t)*math.sin(2*math.pi*31*t)
        else:
            notes=[220,275,330,440] if kind=='feast' else [330,440,495,660]
            value=sum(.018*math.sin(2*math.pi*f*t) for f in notes)
            beat=t%1.5; n=notes[int(t/1.5)%len(notes)]
            value+=.07*math.exp(-beat*4)*math.sin(2*math.pi*n*t)*(1-math.exp(-beat*35))
            if kind=='meadow':
                u=t%4
                if 1<u<1.32:value+=.03*math.sin(math.pi*(u-1)/.32)*math.sin(2*math.pi*(1700*(u-1)+700*(u-1)**2))
        samples.append(struct.pack('<h',round(max(-1,min(1,value))*32767)))
    with wave.open(out,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes(b''.join(samples))
    return out.getvalue()
for kind in ['meadow','ash','feast']:
    p=root/f'apps/mobile/assets/audio/round-door-{kind}.wav'; data=render(kind)
    if '--check' in sys.argv:assert p.read_bytes()==data, p
    else:p.write_bytes(data)
print('Verified three original 12-second mono PCM loops.' if '--check' in sys.argv else 'Built three original 12-second mono PCM loops.')

# A short original bell announces a nearby echo stone without a control overlay.
out=io.BytesIO()
with wave.open(out,'wb') as w:
    w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate)
    samples=[]
    for i in range(round(rate*.14)):
        t=i/rate; env=math.sin(math.pi*t/.14)**2*math.exp(-t*14)
        value=.3*env*(math.sin(2*math.pi*988*t)+.3*math.sin(2*math.pi*2717*t))
        samples.append(struct.pack('<h',round(value*32767)))
    w.writeframes(b''.join(samples))
p=root/'apps/mobile/assets/audio/round-door-echo-ready.wav';data=out.getvalue()
if '--check' in sys.argv:assert p.read_bytes()==data,p
else:p.write_bytes(data)
print('Verified original 140 ms echo bell.' if '--check' in sys.argv else 'Built original 140 ms echo bell.')
