let ctx: AudioContext | null = null;

/** 브라우저는 누르기 전까지 소리를 막으므로, 버튼을 누를 때 처음 만든다 */
export const audio = () => {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") {
    ctx.resume();
  }
  return ctx;
};

/** 외부 음원 없이 그때그때 만드는 짧은 소리 */
export const tone = (
  freq: number,
  {
    at,
    length = 0.18,
    type = "triangle",
    gain = 0.22,
    to,
  }: {
    at?: number;
    length?: number;
    type?: OscillatorType;
    gain?: number;
    to?: number;
  } = {},
) => {
  const c = audio();
  const t = at ?? c.currentTime;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) {
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
  }
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(c.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
  return osc;
};

export const win = () => {
  const now = audio().currentTime;
  [523, 659, 784, 1047].forEach((f, i) =>
    tone(f, { at: now + i * 0.09, length: 0.3 }),
  );
};

export const lose = () =>
  tone(220, { to: 90, length: 0.4, type: "sawtooth", gain: 0.1 });
