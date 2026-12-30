"""이어지는 장면을 한 번에 읽혀 후보를 만든다. smishing-natural/raw/<말투>-<묶음>-<시드>.wav"""
import os, sys, time
from pathlib import Path
H=Path(__file__).resolve().parent; R=H.parent
os.environ.update(HF_HUB_OFFLINE="1",TRANSFORMERS_OFFLINE="1",HF_HOME=str(R/"cache/hf")); sys.stdout.reconfigure(encoding="utf-8")
from script import GROUPS, STYLES
import soundfile as sf, torch
from qwen_tts import Qwen3TTSModel
assert torch.cuda.is_available()
m=Qwen3TTSModel.from_pretrained(str(R/"models/Qwen3-TTS-12Hz-1.7B-CustomVoice"),device_map="cuda:0",dtype=torch.bfloat16,attn_implementation="sdpa")
(H/"raw").mkdir(exist_ok=True); t=time.time()
for seed in [1,2,3,4,5,6]:
  for st,ins in STYLES.items():
    torch.manual_seed(seed); g=list(GROUPS)
    w,sr=m.generate_custom_voice(text=[" ".join(x[1] for x in GROUPS[k]) for k in g],language=["Korean"]*len(g),speaker=["Sohee"]*len(g),instruct=[ins]*len(g),max_new_tokens=400)
    for k,x in zip(g,w): sf.write(H/f"raw/{st}-{k}-{seed}.wav",x,sr)
    print(st,seed,[round(len(x)/sr,1) for x in w],f"{time.time()-t:.0f}s",flush=True)
