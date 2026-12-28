// 스미싱 예방 영상 음악. 120BPM, 장면 시각은 src/smishing-timing.ts와 같다.
// 실행: node scripts/make-smishing-audio.mjs
import { S } from "../src/smishing-timing.ts";
import { createSynth } from "./synth.mjs";

const { spicc, bass, pad, bell, kick, snare, hat, boom, whoosh, tick, save } =
  createSynth(60);
const C = [48, 60, 64, 67, 72];
const F = [41, 60, 65, 69, 72];
const G = [43, 59, 62, 67, 71];
const Am = [45, 57, 60, 64, 69];
const Dm = [50, 57, 62, 65, 69];
const E = [40, 56, 59, 64, 68];

/** 두 박자 단위로 화음을 깔고 반주를 얹는다 */
const section = (from, to, chords, { v = 0.3, beat = 0, bright = 1100 }) => {
  for (let t = from, c = 0; t < to - 0.01; t += 2, c++) {
    const ch = chords[c % chords.length];
    const d = Math.min(2, to - t);
    pad(t, d - 0.1, ch.slice(1), 0.11, bright);
    for (let e = 0; e * 0.25 < d - 0.01; e++) {
      const at = t + e * 0.25;
      if (v && (e % 2 === 0 || beat > 1))
        spicc(
          at,
          ch[1 + ((e * 3) % 4)] + 12,
          e % 2 ? v * 0.55 : v,
          e % 2 ? 0.4 : -0.4,
        );
      if (e % 4 === 0) bass(at, ch[0], 0.4);
      if (beat && e % 4 === 0) kick(at, 0.4);
      if (beat && e % 4 === 2) snare(at, 0.17);
      if (beat && e % 2) hat(at, 0.1, 0.3);
    }
  }
};
// 밝은 광고 → 함정에서 끊김 → 긴장 → 숫자 → 행동
section(0, 7.5, [C, F, G, C], { v: 0.32, beat: 1, bright: 1500 });
pad(7.9, 1.4, G.slice(1), 0.09, 900);
section(11.8, 14.5, [Am, E], { v: 0.12, bright: 600 });
section(S.spread, S.news, [Am, Dm, E, Am], { v: 0.22, bright: 750 });
section(S.news, S.words, [Am, F, C, G, Dm, F, Am, E, E], {
  v: 0.3,
  beat: 2,
  bright: 1100,
});
section(S.words, S.steps, [Am, F, G, G], { v: 0.34, beat: 1, bright: 1300 });
section(S.steps, S.end, [C, G, Am, F, C, G], { v: 0.3, beat: 1, bright: 1400 });
section(56, 58.5, [F, C], { v: 0.24, bright: 1300 });
pad(58, 1.4, C.slice(1), 0.13, 1300);

bell(0.05, 84, 0.16, -0.2);
bell(0.9, 88, 0.14, 0.3);
whoosh(3.6, 1.2, 0.3);
// 문자 도착
bell(4.2, 88, 0.2, 0.3);
bell(4.34, 83, 0.18, 0.3);
[0, 0.12, 0.24, 0.36].forEach((d) => tick(5 + d, 0.16, 0.3));
whoosh(6.6, 0.6, 0.2);
tick(7.5, 0.5, 0.3);
bell(7.9, 76, 0.16, 0.3);
// 함정
boom(9.5, 0.75);
pad(9.5, 2, [57, 58, 63, 69], 0.13, 900);
boom(11.8, 0.3);
whoosh(15, 1.2, 0.3);
[0, 0.35, 0.7, 1.05].forEach((d, i) => {
  whoosh(16.45 + d, 0.7, 0.14);
  bell(16.75 + d, 81 - i * 2, 0.14, i % 2 ? 0.6 : -0.6);
});
whoosh(S.news + 0.3, 0.9, 0.36);
for (let i = 0; i < 16; i++) tick(S.news + 0.7 + i * 0.09, 0.14, -0.3);
boom(S.news + 2.2, 0.4);
boom(S.chart + 1.7, 0.4);
bell(S.chart + 2.5, 81, 0.2, 0.2);
[0.35, 0.75, 1.15].forEach((d, i) => tick(S.types + d, 0.3, i * 0.3 - 0.3));
[0.45, 2.3, 4.3].forEach((d, i) => {
  const t = S.words + d;
  boom(t, 0.45);
  bell(t + 0.05, 76 + i * 3, 0.18, 0);
});
for (let i = 0; i < 4; i++) {
  const t = S.steps + i * S.stepLength;
  whoosh(t, 0.5, 0.2);
  bell(t + 0.05, 79 + [0, 2, 4, 7][i], 0.15, -0.3);
}
tick(S.steps + 0.95, 0.5, 0.3);
[0.52, 0.69, 0.86].forEach((d) =>
  bell(S.steps + S.stepLength + d, 86, 0.08, 0.3),
);
tick(S.steps + S.stepLength * 2 + 1.45, 0.4, 0.3);
[0.55, 0.85, 1.15, 1.45].forEach((d, i) =>
  bell(S.steps + S.stepLength * 3 + d, 79 + i * 2, 0.1, 0.3),
);
whoosh(57.1, 0.6, 0.2);
[72, 76, 79, 84].forEach((m, i) =>
  bell(57.4 + i * 0.09, m, 0.17, i * 0.25 - 0.4),
);
save("smishing-theme.wav");
