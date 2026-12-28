// 릴스 음악. 노란 박스가 옮겨 가는 순간마다 소리가 난다.
// 실행: node scripts/make-reels-audio.mjs
// 단어 수나 시각을 바꾸면 src/ReelsCaption.tsx의 T·stops와 맞춘다.
import { createSynth } from "./synth.mjs";

const WORDS = 3;
const { spicc, bass, pad, bell, kick, snare, hat, boom, whoosh, tick, save } =
  createSynth(15);
const Em = [52, 59, 64, 67];
const C = [48, 60, 64, 67];
const G = [55, 59, 62, 67];
const D = [50, 57, 62, 66];
const E = [52, 59, 64, 68];

const groove = (from, to, chords) => {
  for (let k = 0; from + k * 0.5 < to - 0.01; k++) {
    const t = from + k * 0.5;
    const ch = chords[Math.floor(k / 2) % chords.length];
    const root = ((ch[0] - 36) % 12) + 36;
    kick(t, 0.8);
    if (k % 2) snare(t, 0.36);
    bass(t, root, 0.5);
    bass(t + 0.25, root + 12, 0.3);
    hat(t + 0.25, 0.2, 0.2);
    hat(t + 0.125, 0.07, -0.2);
    hat(t + 0.375, 0.07, -0.2);
    [2, 3, 1, 3].forEach((n, i) =>
      spicc(t + i * 0.125, ch[n] + 12, i ? 0.2 : 0.32, i % 2 ? 0.45 : -0.45),
    );
  }
};

// 0–3초: 초읽기
boom(0, 0.6);
pad(0, 3, Em, 0.16, 1000);
[0, 1, 2].forEach((s) => bell(s, 76, 0.2));
for (let i = 0; i < 24; i++)
  tick(i * 0.125, i % 4 ? 0.07 : 0.2, i % 2 ? 0.3 : -0.3);
for (let i = 0; i < 6; i++) bass(i * 0.5, 40, 0.42);
for (let i = 0; i < 4; i++) snare(2.5 + i * 0.125, 0.1 + i * 0.06);
whoosh(2.85, 0.5, 0.5);

// 3–8초: 본 박자. 8초에 음소거되면 음악이 뚝 끊긴다
groove(3, 6, [Em, C, G]);
groove(6, 7.9, [Em, D]);
pad(3, 4.6, Em, 0.1, 900);
[64, 67, 71].forEach((m, i) => {
  boom(3 + i, 0.42);
  bell(3 + i, m + 12, 0.2);
});
whoosh(6.2, 0.9, 0.42);
for (let i = 0; i < WORDS; i++) {
  bell(6.5 + (i * 1.5) / WORDS, [76, 79, 83][i % 3], 0.16);
  tick(8.25 + (i * 1.5) / WORDS, 0.16, 0);
}
tick(7.95, 0.4, 0);

// 10초: 소리가 돌아온다
whoosh(9.85, 0.7, 0.6);
boom(10, 0.75);
groove(10, 13, [C, D, Em]);
pad(10, 2.8, C, 0.12, 1300);
for (let i = 0; i < WORDS; i++) {
  bell(10.25 + (i * 2.25) / WORDS, [76, 78, 83][i % 3], 0.2);
}

// 13–15초: 버튼
whoosh(12.95, 0.5, 0.4);
boom(13, 0.6);
pad(13, 1.4, E, 0.22, 1500);
[0, 1, 2, 3].forEach((k) => kick(13 + k * 0.5, 0.6));
bell(13, 80, 0.16);
bell(13.5, 83, 0.24, -0.3);
bell(14, 88, 0.24, 0.3);
save("reels-theme.wav");
