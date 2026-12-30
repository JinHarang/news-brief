"""mood/ 후보를 음성 인식으로 검사하고 가장 자연스러운 조합을 만든다.
pick2.py <news-brief 경로> <whisper 경로> [--apply]"""
import sys, re, json, itertools, difflib, contextlib, io
from pathlib import Path
import numpy as np, soundfile as sf, librosa, torch
sys.stdout.reconfigure(encoding="utf-8")
H=Path(__file__).resolve().parent; P=Path(sys.argv[1]); SR=48000; HOP=240
src=(H/"pick.py").read_text(encoding="utf-8").split("rep={}")[0]; exec(src)
PLAN=eval(re.search(r"PLAN = (\{.*?\n\})",(H.parent/"smishing/assemble.py").read_text(encoding="utf-8"),re.S)[1],{"L":"left","C":"center"})
from transformers import WhisperForConditionalGeneration, WhisperProcessor
proc=WhisperProcessor.from_pretrained(sys.argv[2]); wm=WhisperForConditionalGeneration.from_pretrained(sys.argv[2],dtype=torch.float16).to("cuda").eval()
def norm(s):
    s=s.replace(",","").replace(" ","")
    for a,b in [("30%","삼십퍼센트"),("30퍼센트","삼십퍼센트"),("219만","이백십구만"),("6000","육천"),("6천","육천"),("2022","이천이십이"),("37000","삼만칠천"),("3만7000","삼만칠천"),("3만7천","삼만칠천"),("한해","한해")]: s=s.replace(a,b)
    return re.sub(r"[^가-힣0-9]","",s)
def hear(xs,sr):
    o=[]
    for i in range(0,len(xs),8):
        f=proc([librosa.resample(x,orig_sr=sr,target_sr=16000) for x in xs[i:i+8]],sampling_rate=16000,return_tensors="pt").input_features.to("cuda",torch.float16)
        with torch.no_grad(): o+=proc.batch_decode(wm.generate(f,language="ko",task="transcribe",max_new_tokens=120),skip_special_tokens=True)
    return o
def err(ref,h): return 1-difflib.SequenceMatcher(None,norm(ref),norm(h),autojunk=False).ratio()
C={}
for g,sc in GROUPS.items():
    C[g]=[]
    for p in sorted((H/"mood").glob(f"{g}-*.wav")):
        x,sr=sf.read(p,dtype="float32"); parts=split(x,sr,sc)
        if parts is None: print(p.stem,"나눔 실패"); continue
        d=[len(y)/sr for y in parts]; hs=hear(parts,sr); er=[err(s[1],h) for s,h in zip(sc,hs)]
        F=[feats(y,sr,s[1]) for y,s in zip(parts,sc)]; over=max(a/s[3] for a,s in zip(d,sc))
        C[g].append(dict(n=p.stem,over=over,er=er,F=F,parts=parts,d=d,hs=hs))
        print(p.stem,"한도",round(over,2),"인식차",[round(e,2) for e in er],"빠르기",[round(float(f[0]),1) for f in F],"높이",[round(float(f[1]),1) for f in F],"" if max(er)<.01 else [h for h,e in zip(hs,er) if e>=.01])
    if g=="a":   # "앱부터"가 뭉개져 따로 또렷하게 읽힌 문장으로 바꾼다
        new=[]; fx=[(q,sf.read(q,dtype="float32")[0]) for q in sorted((H/"fix").glob("*.wav"))]
        for q,z in fx:
            k=np.flatnonzero(abs(z)>.01); z=z[max(0,k[0]-700):k[-1]+1900]; hh=hear([np.pad(z,(int(u*sr),int(v*sr))) for u,v in [(0,0),(0,.3),(.3,.3),(0,.6),(.6,0)]],sr); print(q.stem,hh)
            if max(err(sc[2][1],h) for h in hh)>=.01 or len(z)/sr>1.88: continue
            for c in C[g]:
                lv=lambda v:np.sqrt(np.mean(v[abs(v)>.01]**2))
                y=z*lv(c["parts"][1])/lv(z); d=c["d"][:2]+[len(y)/sr]
                new.append(dict(n=c["n"]+"+"+q.stem,over=max(a/t[3] for a,t in zip(d,sc)),er=c["er"][:2]+[0.],F=c["F"][:2]+[feats(y,sr,sc[2][1])],parts=c["parts"][:2]+[y],d=d,hs=[]))
        C[g]=new
    ok=[c for c in C[g] if c["over"]<=1 and max(c["er"])<.01]
    print("→",g,"통과",len(ok),"/",len(C[g])); C[g]=ok
if not all(C.values()): sys.exit("통과한 후보가 없는 묶음이 있다")
def total(cs):
    F=[f for c in cs for f in c["F"]]; fast=sum(max(0,f[0]-7.5) for f in F)
    jumps=[abs(np.mean([f[1] for f in a["F"]])-np.mean([f[1] for f in b["F"]])) for a,b in zip(cs,cs[1:])]
    return cost(F)+fast+.3*max(jumps)
best=min(itertools.product(*C.values()),key=total)
print("고른 것",[c["n"] for c in best],"점수",round(cost([f for c in best for f in c["F"]]),2))
out=np.zeros(60*SR,np.float32); caps=[]
for c,(g,sc) in zip(best,GROUPS.items()):
    a=np.concatenate(c["parts"]); r=librosa.feature.rms(y=a)[0]; gain=.14/np.sqrt(np.mean(r[r>r.max()*.1]**2))
    for y0,s in zip(c["parts"],sc):
        cp=PLAN[s[0]][2]; y=librosa.resample(y0*gain,orig_sr=sr,target_sr=SR); y[:480]*=np.linspace(0,1,480); y[-1900:]*=np.linspace(1,0,1900)
        i=int(s[2]*SR); out[i:i+len(y)]+=y[:len(out)-i]
        cuts=[0.]
        if len(cp)>1:
            tx=re.split(r"(?<=[.,]) ",s[1]); assert len(tx)==len(cp)
            q=split(y0,sr,[("",t) for t in tx]); assert q, s
            lead=max(0,np.flatnonzero(abs(y0)>.01)[0]-700); acc=lead
            for z in q[:-1]:
                pass
            # 조각의 시작 위치를 원음에서 찾는다
            for z in q[1:]:
                k=next(j for j in range(int(acc),len(y0)) if y0[j]==z[0] and np.array_equal(y0[j:j+400],z[:400])); cuts.append(k/sr); acc=k
        cuts.append(len(y0)/sr+.12)
        for (t,ac,al),b,e in zip(cp,cuts,cuts[1:]): caps.append(dict(text=t,accent=ac,align=al,startMs=round((s[2]+b)*1000),endMs=round((s[2]+e)*1000),timestampMs=None,confidence=None))
hot=abs(out)>.5; out[hot]=np.sign(out[hot])*(.5+.3*np.tanh((abs(out[hot])-.5)/.3))
for a,b in zip(caps,caps[1:]): a["endMs"]=min(a["endMs"],b["startMs"])
A=[s for sc in GROUPS.values() for s in sc]
fin=hear([out[int(s[2]*SR):int((A[i+1][2] if i+1<len(A) else 60)*SR)] for i,s in enumerate(A)],SR)
print("완성본 인식:"); [print(" ",s[0],round(err(s[1],h),2),h) for s,h in zip(A,fin)]
old,osr=sf.read(H/"이전-sohee.wav",dtype="float32")
seg=[old[int(s[2]*osr):int((A[i+1][2] if i+1<len(A) else 60)*osr)] for i,s in enumerate(A)]; oh=hear(seg,osr)
print("이전 음성 인식 차이:",[(s[0],h) for s,h in zip(A,oh) if err(s[1],h)>=.01])
spread=lambda F:round(float(np.ptp([f[1] for f in F])),1)
print("높이 폭(반음) 이전",spread([feats(librosa.resample(z,orig_sr=osr,target_sr=24000),24000,s[1]) for z,s in zip(seg,A)]),"새것",spread([f for c in best for f in c["F"]]))
print("최대",round(float(abs(out).max()),2)); [print(c["startMs"],c["endMs"],c["text"]) for c in caps]
if "--apply" in sys.argv:
    bad=[s[0] for s,h in zip(A,fin) if err(s[1],h)>=.01]
    if bad: sys.exit(f"완성본 검사 실패, 적용 안 함: {bad}")
    sf.write(P/"public/audio/smishing-voice-sohee.wav",out,SR,subtype="PCM_16")
    f=P/"src/smishing-captions-sohee.ts"; head=f.read_text(encoding="utf-8").split("SmishingCaption[] = ")[0]
    f.write_text(head+"SmishingCaption[] = "+json.dumps(caps,ensure_ascii=False,indent=2)+";\n",encoding="utf-8",newline="\n"); print("적용함")
