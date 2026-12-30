"""묶음 음성을 쉼에서 장면별로 나누고, 시간에 들면서 빠르기·높이가 가장 고른 조합으로 내레이션을 만든다."""
import sys, itertools, json
from pathlib import Path
import numpy as np, soundfile as sf, librosa
sys.stdout.reconfigure(encoding="utf-8")
from script import GROUPS, STYLES
H=Path(__file__).resolve().parent; SR=48000; HOP=240
syl=lambda s: sum("가"<=c<="힣" for c in s)
def runs(q):
    e=np.flatnonzero(np.diff(np.r_[0,q.astype(int),0])); return list(zip(e[::2],e[1::2]))
def analyse(x,sr):
    r=librosa.feature.rms(y=x,frame_length=1024,hop_length=HOP)[0]
    return r, r<r.max()*.05
def split(x,sr,scenes):
    k=np.flatnonzero(abs(x)>.01); x=x[max(0,k[0]-700):k[-1]+1900]
    n=len(scenes)
    if n==1: return [x]
    r,q=analyse(x,sr); L=len(r)
    R=[(a,b) for a,b in runs(q) if a>0 and b<L and (b-a)*HOP/sr>.12]
    exp=np.cumsum([syl(s[1]) for s in scenes])[:-1]/sum(syl(s[1]) for s in scenes)
    best=None
    for c in itertools.combinations(R,n-1):
        sc=sum(min((b-a)*HOP/sr,.8)-6*abs((a+b)/2/L-e) for (a,b),e in zip(c,exp))
        if best is None or sc>best[0]: best=(sc,c)
    if best is None: return None
    if max(abs((a+b)/2/L-e) for (a,b),e in zip(best[1],exp))>.12: return None
    out=[];s=0
    for a,b in best[1]:
        out.append(x[s:min(a*HOP+1900,b*HOP)]); s=max(a*HOP,b*HOP-700)
    return out+[x[s:]]
def feats(x,sr,text):
    r,q=analyse(x,sr); voiced=(~q).sum()*HOP/sr
    f=librosa.yin(x,fmin=120,fmax=450,sr=sr,frame_length=1024,hop_length=HOP); m=min(len(f),len(r))
    f=f[:m][r[:m]>r.max()*.25]
    return syl(text)/voiced, 12*np.log2(np.median(f)/200)
def cost(F):   # 장면 사이 빠르기(%)와 높이(반음)의 흩어짐
    F=np.array(F); return np.std(np.log(F[:,0]))/.12+np.std(F[:,1])/1.0
rep={}
for st in STYLES:
    C={}
    for g,sc in GROUPS.items():
        C[g]=[]
        for p in sorted((H/"raw").glob(f"{st}-{g}-*.wav")):
            x,sr=sf.read(p,dtype="float32"); parts=split(x,sr,sc)
            if parts is None: print("나눔 실패",p.stem); continue
            d=[len(y)/sr for y in parts]; over=max(a/s[3] for a,s in zip(d,sc))
            F=[feats(y,sr,s[1]) for y,s in zip(parts,sc)]
            C[g].append((p.stem,over,F,parts,d))
        ok=[c for c in C[g] if c[1]<=1]; print(st,g,"시간에 드는 후보",len(ok),"/",len(C[g]),[round(c[1],2) for c in C[g]])
        C[g]=ok or sorted(C[g],key=lambda c:c[1])[:1]
    best=min(itertools.product(*C.values()),key=lambda c:cost([f for y in c for f in y[2]])+5*sum(max(0,y[1]-1) for y in c))
    out=np.zeros(60*SR,np.float32); info=[]
    for c,(g,sc) in zip(best,GROUPS.items()):
        # 크기는 묶음 단위로 맞춰 문장 사이의 자연스러운 강약을 남긴다
        a=np.concatenate(c[3]); r=librosa.feature.rms(y=a)[0]; gain=.14/np.sqrt(np.mean(r[r>r.max()*.1]**2))
        for y,s,d,f in zip(c[3],sc,c[4],c[2]):
            y=librosa.resample(y*gain,orig_sr=sr,target_sr=SR); y[:480]*=np.linspace(0,1,480); y[-1900:]*=np.linspace(1,0,1900)
            i=int(s[2]*SR); y=y[:len(out)-i]; out[i:i+len(y)]+=y
            info.append(dict(scene=s[0],src=c[0],dur=round(d,2),room=s[3],rate=round(float(f[0]),2),pitch=round(float(f[1]),2)))
    hot=abs(out)>.5; out[hot]=np.sign(out[hot])*(.5+.3*np.tanh((abs(out[hot])-.5)/.3))
    sf.write(H/f"새버전-{st}.wav",out,SR,subtype="PCM_16"); rep[st]=info
    print("==",st,"고르기 점수",round(cost([(i["rate"],i["pitch"]) for i in info]),2)); [print(i) for i in info]
# 지금 쓰는 음성을 같은 방법으로 잰다
x,sr=sf.read(H.parents[1]/"Documents/my-web/news-brief/public/audio/smishing-voice-sohee.wav",dtype="float32"); x=librosa.resample(x,orig_sr=sr,target_sr=24000)
A=[s for g in GROUPS.values() for s in g]; F=[]
for i,s in enumerate(A):
    e=A[i+1][2] if i+1<len(A) else 60; y=x[int(s[2]*24000):int(e*24000)-1200]; F.append(feats(y,24000,s[1]))
print("== 지금 음성 점수",round(cost(F),2),[(round(float(a),2),round(float(b),2)) for a,b in F])
json.dump(rep,open(H/"picked.json","w",encoding="utf-8"),ensure_ascii=False,indent=1)
