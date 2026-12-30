"""SmishingFilm 내레이션 후보. 이어지는 문장은 한 번에 읽혀 억양을 잇는다.
venv\\Scripts\\python.exe smishing\\takes.py  →  smishing\\takes\\<말투>\\<장면>-<시드>.wav, takes.json"""
import json, os, sys, time
from pathlib import Path
HERE = Path(__file__).resolve().parent; ROOT = HERE.parent
os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", HF_HOME=str(ROOT / "cache" / "hf"))
sys.stdout.reconfigure(encoding="utf-8")

# (장면, 말할 수 있는 시간(초), 대본)
GROUPS = [
    ("open", 3.1, "수분 크림이 30% 할인이래요."),
    ("reveal", 4.0, "그런데, 모르는 번호가 보낸 문자였어요."),
    ("dialog", 1.8, "앱부터 깔라고 하네요."),
    ("trap", 4.6, "할인은 미끼예요. 여기서 설치하지 않는 게 중요해요."),
    ("spread", 5.2, "악성 앱이 깔리면, 지인에게도 비슷한 문자가 갈 수 있어요."),
    ("news", 5.0, "한 해에만 219만 건. 하루 평균 6천 건꼴이에요."),
    ("chart", 5.2, "2022년엔 3만 7천 건쯤이었는데, 정말 많이 늘었죠."),
    ("types", 4.5, "정부나 공공기관인 척하는 문자가 가장 많아요."),
    ("words", 6.0, "급하다고 해도, 쿠폰을 준다고 해도, 내가 직접 찾아가서 확인하세요."),
    ("step1", 2.7, "먼저 통신부터 끊으세요."),
    ("step2", 2.7, "신고는 다른 전화로 하시고요."),
    ("step3", 2.7, "찾아낸 악성 앱은 바로 지우세요."),
    ("step4", 2.7, "몰래 결제된 게 없는지도 살펴보세요."),
    ("end", 3.2, "의심되면, 누르기 전에 먼저 확인하세요."),
]
STYLES = {
    "차분": "친한 사람에게 조곤조곤 알려 주듯, 차분하고 따뜻하게 말하세요. 광고처럼 과장하지 마세요.",
    "대화": "옆에 있는 친구에게 이야기하듯 편안하고 자연스러운 대화체로 말하세요.",
}
SEEDS = [7, 21, 42]
# 장면 이름을 주면 그 장면만 다시 만든다
if sys.argv[1:]:
    GROUPS = [g for g in GROUPS if g[0] in sys.argv[1:]]

import soundfile as sf, torch
from qwen_tts import Qwen3TTSModel
assert torch.cuda.is_available(), "GPU를 찾지 못했습니다"
m = Qwen3TTSModel.from_pretrained(str(ROOT / "models/Qwen3-TTS-12Hz-1.7B-CustomVoice"),
                                  device_map="cuda:0", dtype=torch.bfloat16, attn_implementation="sdpa")
rows = []; t0 = time.time()
for style, ins in STYLES.items():
    (HERE / "takes" / style).mkdir(parents=True, exist_ok=True)
    for seed in SEEDS:
        for i in range(0, len(GROUPS), 7):
            g = GROUPS[i:i + 7]; n = len(g); torch.manual_seed(seed)
            wavs, sr = m.generate_custom_voice(text=[x[2] for x in g], language=["Korean"] * n,
                                               speaker=["Sohee"] * n, instruct=[ins] * n, max_new_tokens=200)
            for (name, room, text), w in zip(g, wavs):
                k = (abs(w) > 0.01).nonzero()[0]; d = float(k[-1] - k[0]) / sr if len(k) else 0
                f = HERE / "takes" / style / f"{name}-{seed}.wav"; sf.write(f, w, sr)
                rows.append(dict(style=style, seed=seed, scene=name, room=room, dur=round(d, 2), fits=0 < d <= room, text=text))
        print(style, seed, f"{time.time() - t0:.0f}초", flush=True)
old = HERE / "takes.json"
if sys.argv[1:] and old.exists():
    rows += [r for r in json.loads(old.read_text(encoding="utf-8")) if r["scene"] not in sys.argv[1:]]
(HERE / "takes.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
for name, room, _ in GROUPS:
    print(name, room, [f"{r['style']}{r['seed']}:{r['dur']}{'' if r['fits'] else '!'}" for r in rows if r["scene"] == name])
