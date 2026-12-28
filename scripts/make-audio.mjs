// 뉴스 브리핑 테마. 실행: node scripts/make-audio.mjs
import { createSynth } from "./synth.mjs";

const BEAT = 0.5; // 120BPM, 한 마디 = 2초
const { spicc, bass, pad, bell, kick, snare, hat, boom, whoosh, tick, save } =
  createSynth(24);

// ── 화성: 마디마다 하나씩, 마지막은 장조로 밝게 끝난다 ──
const Dm = [50, 57, 62, 65];
const Bb = [46, 58, 62, 65];
const F = [53, 57, 60, 65];
const C = [48, 55, 60, 64];
const Gm = [55, 58, 62, 67];
const D = [50, 57, 62, 66];
const bars = [Dm, Dm, Bb, C, Dm, F, C, Bb, Gm, C, D, D];

bars.forEach((ch, b) => {
  const t = b * 2;
  const root = ((ch[0] - 36) % 12) + 36;
  if (b === 11) return;
  pad(t, b === 10 ? 3.3 : 2, ch, b === 0 ? 0.16 : 0.2, b < 4 ? 900 : 1300);
  if (b === 10) {
    bass(t, root, 0.6);
    return;
  }
  if (b === 0) return;
  for (let e = 0; e < 8; e++) {
    const pat = [0, 2, 3, 2, 1, 2, 3, 2][e];
    spicc(
      t + (e * BEAT) / 2,
      ch[pat] + 12,
      e % 4 === 0 ? 0.5 : 0.33,
      e % 2 ? 0.35 : -0.35,
    );
    if (e % 2 === 0) bass(t + (e * BEAT) / 2, e === 6 ? root + 7 : root, 0.42);
    if (b >= 4) hat(t + (e * BEAT) / 2, e % 2 ? 0.16 : 0.08, 0.25);
  }
  kick(t, 0.75);
  kick(t + 2 * BEAT, 0.65);
  if (b >= 4) {
    snare(t + BEAT, 0.34);
    snare(t + 3 * BEAT, 0.34);
  }
});

// ── 화면과 맞춘 소리 ──
whoosh(0.32, 0.55, 0.5);
boom(0.4, 0.7);
bell(0.75, 86, 0.1);
whoosh(1.8, 0.9, 0.38);
boom(2, 0.45);
[8, 14, 20].forEach((c) => {
  whoosh(c, 0.85, 0.6);
  boom(c, 0.55);
});
[74, 77, 81].forEach((m, i) => bell(8.1 + i * 0.25, m, 0.15, (i - 1) * 0.5));
for (let i = 0; i < 20; i++) tick(8.8 + i * 0.045, 0.07, 0.5);
bell(16.1, 81, 0.14, 0.4); // +21% 막대가 자라기 시작
bell(16.6, 86, 0.16, 0.4);
[74, 78, 81, 86].forEach((m, i) =>
  bell(20.1 + i * 0.12, m, 0.12, (i - 1.5) * 0.3),
);

save("news-theme.wav");
