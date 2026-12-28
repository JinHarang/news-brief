// 제품 광고 음악. 120BPM, 장면 시각은 src/promo-motion.ts와 같다.
// 실행: node scripts/make-promo-audio.mjs
import { createSynth } from "./synth.mjs";

const { spicc, bass, pad, bell, kick, snare, hat, boom, whoosh, tick, save } =
  createSynth(15);
const D = [50, 62, 66, 69, 73];
const Bm = [47, 62, 66, 71, 74];
const G = [43, 59, 62, 67, 74];
const A = [45, 61, 64, 69, 73];
// 2초마다 한 화음
[D, Bm, G, A, D, G, A, D].forEach((ch, c) => {
  const t = c * 2;
  const d = c === 7 ? 1 : 2;
  pad(t, d, ch.slice(1), 0.13, c < 4 ? 900 : 1300);
  const full = c >= 4;
  for (let e = 0; e < d * 4; e++) {
    const at = t + e * 0.25;
    if (c > 0)
      spicc(
        at,
        ch[1 + ((e * 3) % 4)] + 12,
        e % 2 ? 0.22 : 0.36,
        e % 2 ? 0.4 : -0.4,
      );
    if (e % 4 === 0 || (full && e % 4 === 3)) bass(at, ch[0], 0.45);
    if (c > 0 && e % 4 === 0) kick(at, full ? 0.6 : 0.35);
    if (full && e % 4 === 2) snare(at, 0.28);
    if (c > 1 && e % 2) hat(at, full ? 0.14 : 0.08, 0.3);
  }
});
bell(0.1, 81, 0.2, 0.3);
bell(1.5, 86, 0.14, -0.2);
whoosh(3.05, 0.9, 0.3);
// 물방울 24개
const scale = [74, 76, 78, 81, 83, 86];
for (let i = 0; i < 24; i++)
  bell(
    3.3 + i * 0.055,
    scale[i % 6] + (i > 11 ? 12 : 0),
    0.045,
    Math.sin(i / 3.8) * 0.8,
  );
[3.45, 5.1, 6.6].forEach(
  (t, i) => tick(t, 0.3, -0.3) || bell(t, 81 + i * 2, 0.16, -0.3),
);
boom(5.35, 0.3);
whoosh(6.8, 0.9, 0.22);
// 할인
whoosh(7.95, 0.7, 0.4);
boom(8, 0.7);
for (let i = 0; i < 12; i++) tick(8.34 + i * 0.055, 0.16, -0.3);
whoosh(9.9, 0.4, 0.3);
for (let i = 0; i < 9; i++) tick(10.02 + i * 0.065, 0.18, -0.2);
boom(10.6, 0.5);
[78, 81, 86].forEach((m, i) => bell(10.6 + i * 0.04, m, 0.16, i * 0.3 - 0.3));
// 뚜껑이 닫히고 버튼이 나온다
whoosh(12.2, 0.6, 0.3);
boom(12.5, 0.6);
[74, 78, 81, 86].forEach((m, i) =>
  bell(12.5 + i * 0.05, m, 0.15, i * 0.25 - 0.4),
);
save("promo-theme.wav");
