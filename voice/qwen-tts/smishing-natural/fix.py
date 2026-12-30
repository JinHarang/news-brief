import sys,time; sys.stdout.reconfigure(encoding="utf-8")
from pathlib import Path
import soundfile as sf, torch, librosa
from qwen_tts import Qwen3TTSModel
H=Path(__file__).resolve().parent; (H/"fix").mkdir(exist_ok=True)
m=Qwen3TTSModel.from_pretrained(str(H.parent/"models/Qwen3-TTS-12Hz-1.7B-CustomVoice"),device_map="cuda:0",dtype=torch.bfloat16,attn_implementation="sdpa")
T=["앱부터 깔라고 하네요.","앱 부터 깔라고 하네요.","앱뿌터 깔라고 하네요."]
I="실제 사람이 옆에서 이야기해 주듯 자연스럽게, 살짝 의아해하며 또박또박 말하세요."
t=time.time()
for r in range(4):
    torch.manual_seed(50+r)
    w,sr=m.generate_custom_voice(text=T,language=["Korean"]*3,speaker=["Sohee"]*3,instruct=[I]*3,max_new_tokens=60)
    for i,x in enumerate(w): sf.write(H/f"fix/{i}-{r}.wav",x,sr)
    print(r,f"{time.time()-t:.0f}s",flush=True)
del m; torch.cuda.empty_cache()
from transformers import WhisperForConditionalGeneration as W, WhisperProcessor as Q
p=Q.from_pretrained(sys.argv[1]); wm=W.from_pretrained(sys.argv[1],dtype=torch.float16).to("cuda")
for f in sorted((H/"fix").glob("*.wav"))+sorted((H/"mood").glob("a-*.wav"))+[H/"이전-sohee.wav"]:
    x,s=sf.read(f,dtype="float32")
    if "이전" in f.name: x=x[int(7.5*s):int(9.6*s)]
    import numpy as np; k=np.flatnonzero(abs(x)>.01); 
    a=p(librosa.resample(x,orig_sr=s,target_sr=16000),sampling_rate=16000,return_tensors="pt").input_features.to("cuda",torch.float16)
    print(f.name,round((k[-1]-k[0])/s,2),p.batch_decode(wm.generate(a,language="ko",task="transcribe",max_new_tokens=100),skip_special_tokens=True)[0])
