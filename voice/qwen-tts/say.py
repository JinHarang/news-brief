"""Qwen3-TTS CustomVoice로 문장을 WAV로 만든다. 인터넷 없이 동작한다.

한 문장:  venv\\Scripts\\python.exe say.py --text "안녕하세요" --out hello.wav
여러 문장: venv\\Scripts\\python.exe say.py --json lines.json --outdir out
          lines.json은 문자열 배열이고 out\\0.wav, 1.wav ... 로 저장한다.
"""
import argparse, json, os, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["HF_HOME"] = str(ROOT / "cache" / "hf")
sys.stdout.reconfigure(encoding="utf-8")

p = argparse.ArgumentParser()
p.add_argument("--text")
p.add_argument("--out", default="out.wav")
p.add_argument("--json")
p.add_argument("--outdir", default="out")
p.add_argument("--speaker", default="Sohee")
p.add_argument("--language", default="Korean")
p.add_argument("--instruct", default="")
p.add_argument("--seed", type=int, default=7)
p.add_argument("--batch", type=int, default=6)
a = p.parse_args()

import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

t = time.time()
gpu = torch.cuda.is_available()
model = Qwen3TTSModel.from_pretrained(
    str(ROOT / "models" / "Qwen3-TTS-12Hz-1.7B-CustomVoice"),
    device_map="cuda:0" if gpu else "cpu",
    dtype=torch.bfloat16 if gpu else torch.float32,
    attn_implementation="sdpa",
)
print("장치:", torch.cuda.get_device_name(0) if gpu else "CPU", f"/ 불러오기 {time.time()-t:.1f}초")

if a.json:
    texts = json.loads(Path(a.json).read_text(encoding="utf-8"))
    Path(a.outdir).mkdir(parents=True, exist_ok=True)
    outs = [Path(a.outdir) / f"{i}.wav" for i in range(len(texts))]
elif a.text:
    texts, outs = [a.text], [Path(a.out)]
else:
    p.error("--text 또는 --json이 필요합니다")

t = time.time()
for i in range(0, len(texts), a.batch):
    part = texts[i : i + a.batch]
    torch.manual_seed(a.seed)
    wavs, sr = model.generate_custom_voice(
        text=part,
        language=[a.language] * len(part),
        speaker=[a.speaker] * len(part),
        instruct=[a.instruct] * len(part),
        max_new_tokens=400,
    )
    for w, o in zip(wavs, outs[i:]):
        sf.write(o, w, sr)
        print(f"{o}  {len(w)/sr:.2f}초", flush=True)
print(f"생성 {time.time()-t:.1f}초", f"/ GPU 메모리 최대 {torch.cuda.max_memory_allocated()/1e9:.1f}GB" if gpu else "")
