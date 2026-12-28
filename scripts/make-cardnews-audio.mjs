// 카드뉴스 음악. 100BPM이라 카드가 넘어가는 2.4초가 정확히 네 박자다.
// 실행: node scripts/make-cardnews-audio.mjs
import { createSynth } from "./synth.mjs";

const { spicc, bass, pad, bell, kick, hat, boom, whoosh, tick, save } =
  createSynth(15);
const BEAT = 0.6;
const CARD = 2.4;

const C = [48, 60, 64, 67];
const F = [53, 60, 65, 69];
const Am = [57, 60, 64, 69];
const G = [55, 59, 62, 67];
[C, F, Am, G, F, C].forEach((ch, c) => {
  const t = c * CARD;
  const root = ((ch[0] - 36) % 12) + 36;
  pad(t, c === 5 ? 2.2 : CARD, ch, 0.13, 1000);
  for (let e = 0; e < 8; e++) {
    if (c === 5 && e > 5) break;
    const m = ch[[0, 2, 3, 1, 2, 3, 1, 2][e]] + 12;
    const at = t + (e * BEAT) / 2;
    spicc(at, m, e % 4 ? 0.3 : 0.45, e % 2 ? 0.35 : -0.35);
    if (e % 2 === 0) bell(at, m, 0.07, e % 4 ? 0.3 : -0.3);
    if (e % 4 === 0) bass(at, root, 0.42);
    if (e % 4 === 0) kick(at, 0.45);
    if (e % 2) hat(at, 0.09, 0.25);
  }
  if (c) whoosh(t + 0.3, 0.6, 0.2);
});

// 표지: 부채꼴이 20분만큼 돌아간다
for (let i = 0; i < 8; i++) tick(0.45 + i * 0.13, 0.12, 0.3);
bell(1.7, 84, 0.18, 0.3);
// 책상: 스탠드가 켜지고 물건이 치워진다
tick(CARD + 0.75, 0.32, 0.3);
[0, 1, 2].forEach((i) => whoosh(CARD + 1.4 + i * 0.1, 0.45, 0.16));
// 타이머: 째깍거리다가 울린다
for (let i = 0; i < 9; i++)
  tick(CARD * 2 + 0.78 + i * 0.125, i % 2 ? 0.14 : 0.22, 0.2);
for (let i = 0; i < 5; i++)
  bell(CARD * 2 + 1.9 + i * 0.075, i % 2 ? 91 : 88, 0.13, 0.2);
// 노트: 연필이 사각거린다
for (let i = 0; i < 22; i++)
  hat(CARD * 3 + 0.8 + i * 0.057, i % 2 ? 0.1 : 0.16, -0.2 + i * 0.02);
// 달력: 동그라미가 하나씩. 놓친 여섯째 날은 소리도 쉰다
const up = [60, 62, 64, 67, 69, 0, 72, 74, 76, 79, 81, 84];
up.forEach(
  (m, i) =>
    m && bell(CARD * 4 + 0.9 + i * 0.11, m, 0.15, (i % 7) * 0.12 - 0.36),
);
// 마무리: 저장, 공유
boom(CARD * 5 + 0.3, 0.35);
bell(CARD * 5 + 1.3, 79, 0.24, -0.3);
bell(CARD * 5 + 1.75, 84, 0.24, 0.3);
save("cardnews-theme.wav");
