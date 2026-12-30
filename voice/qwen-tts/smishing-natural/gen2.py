"""장면 분위기별 말투로 후보를 만든다. mood/<묶음>-<번호>.wav"""
import os, sys, time
from pathlib import Path
H=Path(__file__).resolve().parent; R=H.parent
os.environ.update(HF_HUB_OFFLINE="1",TRANSFORMERS_OFFLINE="1",HF_HOME=str(R/"cache/hf")); sys.stdout.reconfigure(encoding="utf-8")
from script import GROUPS
import soundfile as sf, torch
from qwen_tts import Qwen3TTSModel
BASE="실제 사람이 옆에서 이야기해 주듯 자연스럽게 말하세요. "
MOOD={"a":BASE+"가볍고 편안하게 시작해서, 뒤로 갈수록 살짝 의아해하는 느낌으로.",
"b":BASE+"목소리를 조금 낮추고 진지하게, 걱정하는 마음으로.",
"c":BASE+"담백하고 또렷하게, 사실을 차분히 전하듯.",
"d":BASE+"천천히, 진심으로 당부하듯.",
"e":BASE+"차분하고 믿음직하게, 하나씩 안내하듯."}
m=Qwen3TTSModel.from_pretrained(str(R/"models/Qwen3-TTS-12Hz-1.7B-CustomVoice"),device_map="cuda:0",dtype=torch.bfloat16,attn_implementation="sdpa")
(H/"mood").mkdir(exist_ok=True); t=time.time(); N=2
for rnd in range(5):
  for k,sc in GROUPS.items():
    if (H/f"mood/{k}-{rnd*N}.wav").exists(): continue
    torch.manual_seed(100+rnd)
    w,sr=m.generate_custom_voice(text=[" ".join(x[1] for x in sc)]*N,language=["Korean"]*N,speaker=["Sohee"]*N,instruct=[MOOD[k]]*N,max_new_tokens=330)
    for i,x in enumerate(w): sf.write(H/f"mood/{k}-{rnd*N+i}.wav",x,sr)
    torch.cuda.empty_cache()
    print(k,rnd,[round(len(x)/sr,1) for x in w],f"{time.time()-t:.0f}s",flush=True)
print("끝")
