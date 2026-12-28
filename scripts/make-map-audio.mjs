// 지도 영상 음악. 120BPM, 장면 시각은 src/map-camera.ts와 같다.
// 실행: node scripts/make-map-audio.mjs
import { createSynth } from "./synth.mjs";

const { spicc, bass, pad, bell, kick, snare, hat, boom, whoosh, tick, save } =
  createSynth(18);
const G = [43, 59, 62, 67, 71];
const C = [48, 60, 64, 67, 72];
const Em = [52, 59, 64, 67, 71];
const D = [50, 57, 62, 66, 69];
[G, C, G, Em, C, D, Em, C, G].forEach((ch, c) => {
  const t = c * 2;
  const end = c === 8;
  pad(t, end ? 1.2 : 2, ch.slice(1), 0.12, 1100);
  for (let e = 0; e < (end ? 1 : 8); e++) {
    const at = t + e * 0.25;
    const walk = at >= 5.5 && at < 13.3;
    if (e % 2 === 0 || walk)
      spicc(
        at,
        ch[1 + ((e * 3) % 4)] + 12,
        e % 2 ? 0.2 : 0.36,
        e % 2 ? 0.4 : -0.4,
      );
    if (e % 4 === 0) bass(at, ch[0], 0.42);
    if (e % 4 === 0 && at > 2) kick(at, walk ? 0.5 : 0.35);
    if (walk && e % 4 === 2) snare(at, 0.18);
    // 걸음 소리처럼 양쪽을 오간다. 중간 핀에서는 쉰다
    if (walk && !(at >= 9.4 && at < 10.3)) hat(at, 0.13, e % 2 ? 0.35 : -0.35);
  }
});
bell(0.35, 79, 0.14, -0.3);
bell(1, 83, 0.18, 0.3);
whoosh(4, 2, 0.32);
[
  [3.62, 74],
  [9.37, 79],
  [13.52, 83],
].forEach(([t, m]) => {
  boom(t, 0.42);
  bell(t + 0.1, m, 0.2, 0.2);
  tick(t + 0.42, 0.3, 0.2);
});
whoosh(15.3, 1.4, 0.3);
boom(15.75, 0.35);
[74, 79, 83, 86].forEach((m, i) =>
  bell(15.75 + i * 0.07, m, 0.17, i * 0.25 - 0.4),
);
save("map-theme.wav");
