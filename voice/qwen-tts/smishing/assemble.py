"""고른 Sohee 음성을 장면 시각에 놓아 내레이션 WAV와 자막 파일을 만든다.
venv\\Scripts\\python.exe smishing\\assemble.py <news-brief 경로> [말투]"""
import json, re, sys
from pathlib import Path
import librosa, numpy as np, soundfile as sf
sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent; P = Path(sys.argv[1]); style = sys.argv[2] if len(sys.argv) > 2 else "차분"
SR = 48000
# 장면: (시작 식, 시작 초, 시간 한도, [(자막, 강조, 정렬)])
L, C = "left", "center"
PLAN = {
 "open": (0.2, 3.1, [("수분 크림이 30% 할인이래요", "30% 할인", C)]),
 "reveal": (3.4, 4.05, [("그런데, 모르는 번호가 보낸 문자였어요", "모르는 번호", L)]),
 "dialog": (7.55, 1.88, [("앱부터 깔라고 하네요", "앱부터", L)]),
 "trap": (9.75, 4.65, [("할인은 미끼예요", "미끼", L), ("여기서 설치하지 않는 게 중요해요", "설치하지 않는 게", L)]),
 "spread": (15.1, 5.3, [("악성 앱이 깔리면,", "악성 앱", C), ("지인에게도 비슷한 문자가 갈 수 있어요", "지인에게도", C)]),
 "news": (21.2, 5.2, [("한 해에만 219만 건", "219만 건", L), ("하루 평균 6천 건꼴이에요", "6천 건", L)]),
 "chart": (26.7, 5.2, [("2022년엔 3만 7천 건쯤이었는데,", "3만 7천 건", L), ("정말 많이 늘었죠", "많이 늘었죠", L)]),
 "types": (32.3, 4.6, [("정부나 공공기관인 척하는 문자가 가장 많아요", "정부나 공공기관", L)]),
 "words": (37.3, 6.1, [("급하다고 해도,", "급하다고", C), ("쿠폰을 준다고 해도,", "쿠폰", C), ("내가 직접 찾아가서 확인하세요", "내가 직접", C)]),
 "step1": (43.8, 2.75, [("먼저 통신부터 끊으세요", "통신부터", L)]),
 "step2": (46.9, 2.75, [("신고는 다른 전화로 하시고요", "다른 전화", L)]),
 "step3": (50.05, 2.7, [("찾아낸 악성 앱은 바로 지우세요", "바로 지우세요", L)]),
 "step4": (53.15, 2.75, [("몰래 결제된 게 없는지도 살펴보세요", "몰래 결제된 게", L)]),
 "end": (56.5, 3.2, [("의심되면, 누르기 전에 먼저 확인하세요", "먼저 확인", L)]),
}
def load(f):
    x, sr = sf.read(f, dtype="float32"); x = librosa.resample(x, orig_sr=sr, target_sr=SR)
    k = np.flatnonzero(abs(x) > 0.01); return x[max(0, k[0] - 1400):k[-1] + 3800]
def rms(x):
    f = librosa.feature.rms(y=x, frame_length=2048, hop_length=480)[0]; return f
out = np.zeros(60 * SR, np.float32); caps = []; bad = []
for name, (at, room, parts) in PLAN.items():
    c = {f.stem.split("-")[1]: load(f) for f in sorted((HERE / "takes" / style).glob(f"{name}-*.wav"))}
    d = {s: len(x) / SR for s, x in c.items()}; ok = [s for s in d if d[s] <= room]
    # 시간 안에 드는 것 가운데 길이가 중간인 것(너무 빠르거나 늘어진 것을 피한다)
    pool = sorted(ok or d, key=d.get); s = pool[len(pool) // 2] if ok else pool[0]
    x = c[s]; r = rms(x)
    if not ok: bad.append(name)
    x = x * (0.14 / max(1e-4, np.sqrt(np.mean(r[r > r.max() * .1] ** 2))))
    n = 480; x[:n] *= np.linspace(0, 1, n); x[-2400:] *= np.linspace(1, 0, 2400)
    i = int(at * SR); out[i:i + len(x)] += x[:len(out) - i]
    # 자막은 쉼(가장 긴 무음)에서 나눈다
    w = np.cumsum([len(p[0]) for p in parts]) / sum(len(p[0]) for p in parts); cuts = [0.0]
    quiet = r < r.max() * 0.06
    for e in w[:-1]:
        runs = []; k = 0
        while k < len(quiet):
            if quiet[k]:
                j = k
                while j < len(quiet) and quiet[j]: j += 1
                mid = (k + j) / 2 / len(quiet)
                if abs(mid - e) < 0.2: runs.append((j - k, j * 480 / SR))
                k = j
            else: k += 1
        cuts.append(max(runs)[1] - 0.05 if runs else e * len(x) / SR)
    cuts.append(len(x) / SR + 0.12)
    for (t, a, al), b, e in zip(parts, cuts, cuts[1:]):
        assert a in t; caps.append(dict(text=t, accent=a, align=al, startMs=round((at + b) * 1000), endMs=round((at + e) * 1000), timestampMs=None, confidence=None))
    print(f"{name:7} 시드 {s:>2} {d[s]:.2f}/{room}초 후보 {[round(v,2) for v in d.values()]} 나눔 {[round(v,2) for v in cuts[1:-1]]}")
# 튀는 소리만 부드럽게 눌러 전체를 키운다
K = 0.5; hot = abs(out) > K; out[hot] = np.sign(out[hot]) * (K + 0.3 * np.tanh((abs(out[hot]) - K) / 0.3))
print(f"누른 샘플 {hot.mean():.2%}")
sf.write(P / "public/audio/smishing-voice-sohee.wav", out, SR, subtype="PCM_16")
for a, b in zip(caps, caps[1:]): a["endMs"] = min(a["endMs"], b["startMs"])
(P / "src/smishing-captions-sohee.ts").write_text(
 'import type { SmishingCaption } from "./smishing-captions";\n\n/** Qwen3-TTS(Sohee) 내레이션에 맞춘 자막. 시각은 만든 음성에서 잰 값이다 */\nexport const SOHEE_CAPTIONS: SmishingCaption[] = '
 + json.dumps(caps, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8", newline="\n")
print("peak", round(float(abs(out).max()), 2), "시간 초과:", bad or "없음")
