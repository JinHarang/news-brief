// 월별 구독자 차트 음악. 값이 클수록 높은 음이 난다.
// 실행: node scripts/make-chart-audio.mjs
// 값·시각을 바꾸면 src/Root.tsx의 bars, src/DataChart.tsx의 T와 맞춘다.
import { createSynth } from "./synth.mjs";

const VALUES = [32, 48, 41, 76, 92];
const { spicc, bass, pad, bell, kick, hat, boom, whoosh, save } =
  createSynth(16);

// 값 → D장조 5음계의 음높이
const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];
const lo = Math.min(...VALUES);
const hi = Math.max(...VALUES);
const note = (v) =>
  SCALE[Math.round(((v - lo) / (hi - lo)) * (SCALE.length - 1))];
const pan = (i) => (i - 2) * 0.3;

const D = [50, 57, 62, 66];
const G = [55, 59, 62, 67];
const Bm = [47, 59, 62, 66];
const A = [45, 57, 61, 64];
[D, D, G, Bm, A, G, A, D].forEach((ch, b) => {
  const t = b * 2;
  const root = ((ch[0] - 36) % 12) + 36;
  pad(t, b === 7 ? 1.4 : 2, ch, 0.17, b < 3 ? 900 : 1200);
  if (b === 0 || b === 7) return;
  for (let e = 0; e < 8; e++) {
    if (b >= 3)
      spicc(
        t + e * 0.25,
        ch[[0, 2, 3, 2, 1, 2, 3, 2][e]] + 12,
        0.24,
        e % 2 ? 0.4 : -0.4,
      );
    if (e % 4 === 0) bass(t + e * 0.25, root, 0.4);
    if (b >= 3) hat(t + e * 0.25, e % 2 ? 0.1 : 0.05, 0.25);
  }
  kick(t, 0.5);
  kick(t + 1, 0.42);
});

whoosh(0.3, 0.6, 0.22);
bell(0.4, 74, 0.12);
whoosh(1.7, 0.8, 0.22);
// 막대가 다 자라는 순간. 5월 앞에서 한 박자 쉰다
[2.25, 2.75, 3.25, 3.75, 4.75].forEach((t, i) => {
  const last = i === 4;
  bell(t + 0.3, note(VALUES[i]), last ? 0.34 : 0.24, pan(i));
  spicc(t + 0.3, note(VALUES[i]), 0.4, pan(i));
  if (last) boom(t + 0.3, 0.4);
});
// 선이 각 점을 지날 때
[0, 1, 2, 3, 4].forEach((i) =>
  bell(6.5 + i * 0.5, note(VALUES[i]), 0.2, pan(i)),
);
// 순위대로 자리 이동, 이어서 5위부터 1위까지 배지
whoosh(10.6, 1.2, 0.34);
[...VALUES]
  .sort((a, b) => a - b)
  .forEach((v, k) => bell(11.5 + k * 0.2, note(v), 0.18, pan(4 - k)));
// 5월 막대가 화면을 채운다
whoosh(13.75, 0.9, 0.5);
boom(14, 0.6);
[74, 78, 81, 86].forEach((m, i) =>
  bell(14 + i * 0.09, m, 0.2, (i - 1.5) * 0.3),
);
save("chart-theme.wav");
