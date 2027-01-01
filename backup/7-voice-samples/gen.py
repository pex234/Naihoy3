import json,numpy as np,soundfile as sf,pyworld as pw,onnxruntime as ort
from scipy.signal import butter,sosfilt,fftconvolve
from fastthaig2p.tts import _trim_boundary_tokens
SR=24000
V=json.load(open('k/config.json'))['vocab'];voice=np.load('k/thai_som.npy');S=ort.InferenceSession('k/kokoro_thai.onnx')
# speaker: speed, f0 ratio, formant ratio, pitch-range, breath, reverb
C={'lung':(.84,.56,.87,1.15,.25,0),'ken':(.86,.52,.85,.95,0,0),'han':(.76,.37,.77,.85,.35,.35),
'kaew':(.8,.46,.82,.9,.15,.45),'mae':(.84,.86,.97,.95,.1,0),'lek':(.95,.47,.80,1.2,.05,0)}
L=[('01','ken','pʰom↗ siʔ→ pʰaː↑ kʰwaːj↑ paj↓ haj↓ hɔːt↘ , lɛːw↘ siʔ→ kap↗ maː↑ haː↗ mɛː→ , pʰom↗ san↗.jaː↑'),
('02','mae','tɛː→ tʰaː↓ siʔ→ paj↓ ʔiː↓.liː↗ , ʔaw↓ ka→.diŋ→ nuaj→ niː↘ paj↓ nam↑|kʰɔːŋ↗ pʰɔː→ ʨaw↘|kʰwaːj↑ daj↘ jin↑ siaŋ↗ lɛːw↘ man↑ bɔː→ loŋ↗ fuːŋ↗'),
('03','lung','fon↗ tok↗ lɛːw↘|huaj→ , baŋ↘.faj↑ luŋ↑ bɔː→ sia↗ paw→'),
('04','lung','luŋ↑|lɛːn→ niː↗ , luŋ↑ jaːn→|luŋ↑ jaːn→ ʨon↓ bɔː→ kaː↘ bɔːk↓ mɛː→ ʨaw↘|sip↗ piː↓ lɛːw↘ , kʰeːn↑|luŋ↑ kʰɔː↗.tʰoːt↘'),
('05','lek','haː→ haː→ haː→|fan↑ maː↑ loːt↘|ta→.kut↗ kuː↓ puk↗.seːk↓ ʨet↗ wat→ ʨet↗ waː↑|naŋ↗ niaw↗ kwaː→ kʰwaːj↑ mɯŋ↑ ʔiːk↓'),
('06','han','ka→.diŋ→ nuaj→ nan↘|kuː↓ ʨam↓ siaŋ↗ man↑ daj↘'),
('07','han','pʰɔː→ mɯŋ↑ tʰim↓ kuː↓ waj→ naj↑ doŋ↓ niː↘|haj↓ pʰiː↗ man↑ kin↓ kuː↓ tʰiː↑ laʔ→ nɔːj↘|sip↗ piː↓'),
('08','ken','juː→ niŋ→ niŋ→ dɤː↘ , ʔaːj↘ haːn↗|tʰɯa→ niː↘ miː↑ kʰon↑ jɔːn↘ kap↗ maː↑ haː↗ lɛːw↘'),
('09','kaew','jaj→ kʰɯn↓ laːj↗ dɤː↘ , luːk↘ pʰɔː→|pʰaː↑ kʰwaːj↑ paj↓ haj↓ hɔːt↘|lɛːw↘ pʰaː↑ muː→ kap↗ baːn↘|jaː→ haj↓ pʰaj↗ tok↗ juː→ kʰaːŋ↓ laŋ↗'),
('10','mae','mɛː→ huː↘|mɛː→ huː↘ maː↑ ta→.lɔːt↓')]
GAP={'han':.6,'kaew':.6,'mae':.45,'lung':.28,'ken':.35,'lek':.22}
def syn(p,sp,gap):
    segs=p.split('|');p=' , '.join(segs);cut=[];n=0
    for q in segs[:-1]: n+=len(q);cut.append(n+1);n+=3
    bad=[c for c in p if c not in V]; assert not bad,bad
    a,d=S.run(None,{'input_ids':np.array([[0,*[V[c] for c in p],0]],dtype=np.int64),'ref_s':voice[len(p)-1].astype(np.float32),'speed':np.full(1,sp,dtype=np.float32)})
    d=np.ravel(d);spf=len(a)/d.sum();cs=np.cumsum(d);out=[];prev=0;t=_trim_boundary_tokens(a,d)
    # locate trim offset so cuts land in the trimmed audio
    off=int(np.argmax(np.correlate(a[:len(a)-len(t)+4000],t[2000:6000],'valid')))-2000
    for c in cut:
        lo=int(cs[c]*spf)-off;hi=int(cs[c+1]*spf)-off  # separator token span
        w=240;e=[(t[k:k+w]**2).sum() for k in range(lo-1200,hi+1200,w//2)];m=lo-1200+int(np.argmin(e))*w//2+w//2
        x=t[prev:m].copy();f=np.linspace(1,0,120);x[-120:]*=f
        if prev: x[:120]*=f[::-1]
        out+=[x,np.zeros(int(gap*SR),np.float32)];prev=m
    x=t[prev:].copy();x[:120]*=np.linspace(0,1,120);return np.concatenate(out+[x])
def world(x,f,w,rng,br):
    x=x.astype(np.float64);f0,t=pw.harvest(x,SR,f0_floor=80,f0_ceil=500);sp=pw.cheaptrick(x,f0,t,SR);ap=pw.d4c(x,f0,t,SR)
    v=f0>0
    if v.any(): m=np.exp(np.log(f0[v]).mean());f0[v]=m*f*(f0[v]/m)**rng
    n=sp.shape[1];ix=np.minimum(np.arange(n)/w,n-1)
    sp=np.exp(np.stack([np.interp(ix,np.arange(n),r) for r in np.log(sp+1e-16)]))
    ap=np.stack([np.interp(ix,np.arange(n),r) for r in ap]);ap=np.clip(ap+br*(1-ap)*np.linspace(.2,1,n),0,1)
    return pw.synthesize(f0,np.ascontiguousarray(sp),np.ascontiguousarray(ap),SR),f0[v]
only=None;tag=''
if __name__=='__main__':
    r=np.random.default_rng(1)
    for i,c,ph in L:
        if only and i not in only: continue
        sp,f,w,rng,br,rev=C[c];x,f0=world(syn(ph,sp,GAP[c]),f,w,rng,br)
        x=sosfilt(butter(2,70,'hp',fs=SR,output='sos'),x)
        if rev:
            n=int(1.8*SR);ir=r.normal(size=n)*np.exp(-np.arange(n)/SR*3.5);ir=sosfilt(butter(2,2800,fs=SR,output='sos'),ir);ir/=np.sqrt((ir**2).sum())
            wet=fftconvolve(np.pad(x,(0,n)),ir)[:len(x)+n];x=np.pad(x,(0,n))+rev*wet;x=x[:-SR//2]
        x*=.9/np.abs(x).max();sf.write(f'out/{i}{tag}.wav',x,SR)
        print(i,c,round(len(x)/SR,1),'s f0',np.percentile(f0,[5,50,95]).round())
