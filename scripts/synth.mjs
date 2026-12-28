// 외부 음원·샘플 없이 소리를 합성하는 공용 도구
import { writeFileSync } from "node:fs";

const SR = 48000;

/** DUR초 길이의 곡을 만든다. 악기로 소리를 쌓은 뒤 save(파일명)로 저장한다 */
export const createSynth = (DUR) => {
  const N = SR * DUR;
  const TAU = Math.PI * 2;
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const bus = () => [new Float32Array(N), new Float32Array(N)];
  const music = bus(); // 킥에 맞춰 살짝 눌리는 음악
  const hits = bus(); // 타악기·효과음
  const send = bus(); // 잔향으로 보낼 신호

  const put = (b, i, v, pan = 0, wet = 0) => {
    if (i < 0 || i >= N) return;
    const l = v * Math.cos(((pan + 1) * Math.PI) / 4);
    const r = v * Math.sin(((pan + 1) * Math.PI) / 4);
    b[0][i] += l;
    b[1][i] += r;
    send[0][i] += l * wet;
    send[1][i] += r * wet;
  };
  /** 상태변수 필터 */
  const svf = () => {
    let lo = 0;
    let bd = 0;
    return (x, fc, q = 0.8) => {
      const f = 2 * Math.sin((Math.PI * Math.min(fc, 7500)) / SR);
      lo += f * bd;
      const hi = x - lo - q * bd;
      bd += f * hi;
      return { lo, bd, hi };
    };
  };
  const saw = (ph) => 2 * (ph % 1) - 1;

  /** 짧게 끊는 현악 느낌 */
  const spicc = (t, m, v, pan) => {
    const f = hz(m);
    const flt = svf();
    const s = Math.round(t * SR);
    for (let i = 0; i < 0.34 * SR; i++) {
      const x = i / SR;
      const e = Math.min(1, x / 0.006) * Math.exp(-x / 0.085);
      const o =
        (saw(f * x) + saw(f * 1.004 * x + 0.3) + saw(f * 0.996 * x + 0.6)) / 3;
      put(
        music,
        s + i,
        flt(o, 700 + 3200 * Math.exp(-x / 0.06)).lo * e * v,
        pan,
        0.35,
      );
    }
  };
  const bass = (t, m, v) => {
    const f = hz(m);
    const flt = svf();
    const s = Math.round(t * SR);
    for (let i = 0; i < 0.42 * SR; i++) {
      const x = i / SR;
      const e = Math.min(1, x / 0.005) * Math.exp(-x / 0.17);
      put(
        music,
        s + i,
        (Math.sin(TAU * f * x) * 0.8 + flt(saw(f * x), 420).lo * 0.6) * e * v,
      );
    }
  };
  const pad = (t, d, notes, v, bright = 1000) => {
    notes.forEach((m, k) => {
      const f = hz(m);
      const flt = svf();
      const s = Math.round(t * SR);
      const ph = (k * 0.37) % 1;
      for (let i = 0; i < (d + 0.5) * SR; i++) {
        const x = i / SR;
        const e =
          Math.min(1, x / 0.22) * Math.min(1, Math.max(0, (d + 0.5 - x) / 0.5));
        const o =
          saw(f * 1.003 * x + ph) +
          saw(f * 0.997 * x + ph + 0.5) +
          saw(f * x + 0.2);
        put(
          music,
          s + i,
          (flt(o, bright, 1.2).lo * e * v) / 3,
          (k - 1.5) * 0.35,
          0.4,
        );
      }
    });
  };
  const bell = (t, m, v, pan = 0) => {
    const s = Math.round(t * SR);
    const f = hz(m);
    for (let i = 0; i < 1.6 * SR; i++) {
      const x = i / SR;
      const o =
        Math.sin(TAU * f * x) * Math.exp(-x / 0.5) +
        0.35 * Math.sin(TAU * f * 2.76 * x) * Math.exp(-x / 0.16) +
        0.15 * Math.sin(TAU * f * 5.4 * x) * Math.exp(-x / 0.06);
      put(hits, s + i, o * v * Math.min(1, x / 0.002), pan, 0.6);
    }
  };
  const kicks = [];
  const kick = (t, v) => {
    kicks.push(t);
    const s = Math.round(t * SR);
    let ph = 0;
    for (let i = 0; i < 0.35 * SR; i++) {
      const x = i / SR;
      ph += (48 + 95 * Math.exp(-x / 0.028)) / SR;
      put(
        hits,
        s + i,
        Math.sin(TAU * ph) * Math.exp(-x / 0.11) * Math.min(1, x / 0.001) * v,
      );
    }
  };
  const snare = (t, v) => {
    const s = Math.round(t * SR);
    const flt = svf();
    for (let i = 0; i < 0.22 * SR; i++) {
      const x = i / SR;
      const o =
        flt(rnd(), 2300, 0.9).bd * Math.exp(-x / 0.06) +
        0.4 * Math.sin(TAU * 190 * x) * Math.exp(-x / 0.035);
      put(hits, s + i, o * v, 0, 0.25);
    }
  };
  const hat = (t, v, pan) => {
    const s = Math.round(t * SR);
    const flt = svf();
    for (let i = 0; i < 0.06 * SR; i++) {
      put(
        hits,
        s + i,
        flt(rnd(), 7000, 0.9).hi * Math.exp(-i / SR / 0.014) * v,
        pan,
      );
    }
  };
  /** 낮은 북 + 여운 */
  const boom = (t, v) => {
    const s = Math.round(t * SR);
    const flt = svf();
    let ph = 0;
    for (let i = 0; i < 1.6 * SR; i++) {
      const x = i / SR;
      ph += (41 + 46 * Math.exp(-x / 0.05)) / SR;
      const o =
        Math.sin(TAU * ph) * Math.exp(-x / 0.42) +
        flt(rnd(), 480).lo * 0.7 * Math.exp(-x / 0.09);
      put(hits, s + i, o * v * Math.min(1, x / 0.002), 0, 0.3);
    }
  };
  /** 와이프 띠를 따라 왼쪽에서 오른쪽으로 지나가는 바람 소리 */
  const whoosh = (center, d, v) => {
    const s = Math.round((center - d / 2) * SR);
    const flt = svf();
    const n = Math.round(d * SR);
    for (let i = 0; i < n; i++) {
      const p = i / n;
      const e = Math.sin(Math.PI * p) ** 2.2;
      put(
        hits,
        s + i,
        flt(rnd(), 350 + 2600 * Math.sin(Math.PI * p) ** 1.5, 0.7).bd * e * v,
        p * 1.4 - 0.7,
        0.2,
      );
    }
  };
  const tick = (t, v, pan) => {
    const s = Math.round(t * SR);
    for (let i = 0; i < 0.03 * SR; i++) {
      const x = i / SR;
      put(
        hits,
        s + i,
        Math.sin(TAU * 2100 * x) * Math.exp(-x / 0.005) * v,
        pan,
        0.1,
      );
    }
  };

  const save = (file) => {
    // ── 잔향(빗살 필터 6개 + 전역통과 2개) ──
    const reverb = (x, offs) => {
      const out = new Float32Array(N);
      for (const d0 of [1557, 1617, 1491, 1422, 1277, 1356]) {
        const buf = new Float32Array(d0 + offs);
        let k = 0;
        let lp = 0;
        for (let i = 0; i < N; i++) {
          const y = buf[k];
          lp = y * 0.72 + lp * 0.28;
          buf[k] = x[i] + lp * 0.83;
          k = (k + 1) % buf.length;
          out[i] += y / 6;
        }
      }
      for (const d0 of [225, 556]) {
        const buf = new Float32Array(d0 + offs);
        let k = 0;
        for (let i = 0; i < N; i++) {
          const y = buf[k];
          const v = out[i] + y * 0.5;
          buf[k] = v;
          out[i] = y - v * 0.5;
          k = (k + 1) % buf.length;
        }
      }
      return out;
    };
    const wet = [reverb(send[0], 0), reverb(send[1], 23)];

    const mix = [0, 1].map((c) => {
      const o = new Float32Array(N);
      for (let i = 0; i < N; i++) o[i] = music[c][i];
      for (const t of kicks) {
        const s = Math.round(t * SR);
        for (let i = 0; i < 0.22 * SR && s + i < N; i++)
          o[s + i] *= 1 - 0.32 * Math.exp(-i / SR / 0.07);
      }
      let px = 0;
      let py = 0;
      for (let i = 0; i < N; i++) {
        const x = o[i] + hits[c][i] + wet[c][i] * 0.8;
        py = x - px + 0.9965 * py; // 초저역 제거
        px = x;
        o[i] = py;
      }
      return o;
    });

    // ── 음량: ITU-R BS.1770 가중치로 재서 -15 LUFS, 피크 -1.5dB 이하 ──
    const biquad = (x, [b0, b1, b2, a1, a2]) => {
      const y = new Float32Array(x.length);
      let x1 = 0,
        x2 = 0,
        y1 = 0,
        y2 = 0;
      for (let i = 0; i < x.length; i++) {
        y[i] = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1;
        x1 = x[i];
        y2 = y1;
        y1 = y[i];
      }
      return y;
    };
    const lufs = (ch) => {
      const k = ch.map((x) =>
        biquad(
          biquad(
            x,
            [
              1.53512485958697, -2.69169618940638, 1.19839281085285,
              -1.69065929318241, 0.73248077421585,
            ],
          ),
          [1, -2, 1, -1.99004745483398, 0.99007225036621],
        ),
      );
      const blocks = [];
      for (let s = 0; s + 0.4 * SR <= N; s += 0.1 * SR) {
        let e = 0;
        for (const x of k)
          for (let i = s; i < s + 0.4 * SR; i++) e += x[i] * x[i];
        blocks.push(e / (0.4 * SR));
      }
      const L = (e) => -0.691 + 10 * Math.log10(e);
      const avg = (a) => a.reduce((p, q) => p + q, 0) / a.length;
      const g1 = blocks.filter((e) => e > 0 && L(e) > -70);
      return L(avg(g1.filter((e) => L(e) > L(avg(g1)) - 10)));
    };
    const CEIL = 10 ** (-1.5 / 20);
    let out = mix;
    for (let pass = 0; pass < 4; pass++) {
      const g = 10 ** ((-15 - lufs(out)) / 20);
      // 앞을 내다보는 리미터: 찌그러뜨리지 않고 봉우리만 낮춘다
      const need = new Float32Array(N);
      for (let i = 0; i < N; i++)
        need[i] = Math.min(
          1,
          CEIL / (Math.max(Math.abs(out[0][i]), Math.abs(out[1][i])) * g || 1),
        );
      const A = 240;
      let cur = 1;
      const gain = new Float32Array(N);
      for (let i = N - 1; i >= 0; i--)
        gain[i] = cur = Math.min(need[i], cur + 1 / A);
      cur = 1;
      for (let i = 0; i < N; i++)
        gain[i] = cur = Math.min(gain[i], cur + 1 / (0.12 * SR));
      out = out.map((x) => x.map((v, i) => v * g * gain[i]));
    }
    out = out.map((x) =>
      x.map(
        (v, i) =>
          v *
          Math.min(1, i / (0.01 * SR)) *
          Math.min(1, (N - 1 - i) / (0.9 * SR)) ** 1.3,
      ),
    );

    const wav = Buffer.alloc(44 + N * 4);
    wav.write("RIFF", 0);
    wav.writeUInt32LE(36 + N * 4, 4);
    wav.write("WAVEfmt ", 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(2, 22);
    wav.writeUInt32LE(SR, 24);
    wav.writeUInt32LE(SR * 4, 28);
    wav.writeUInt16LE(4, 32);
    wav.writeUInt16LE(16, 34);
    wav.write("data", 36);
    wav.writeUInt32LE(N * 4, 40);
    let peak = 0;
    let bad = 0;
    for (let i = 0; i < N; i++)
      for (let c = 0; c < 2; c++) {
        const v = out[c][i];
        if (!Number.isFinite(v)) bad++;
        peak = Math.max(peak, Math.abs(v));
        wav.writeInt16LE(
          Math.round(Math.max(-1, Math.min(1, v || 0)) * 32767),
          44 + i * 4 + c * 2,
        );
      }
    writeFileSync(new URL(`../public/audio/${file}`, import.meta.url), wav);
    console.log(
      `LUFS ${lufs(out).toFixed(1)} · peak ${(20 * Math.log10(peak)).toFixed(1)} dBFS · invalid ${bad}`,
    );
    for (let s = 0; s < DUR; s += 2) {
      let e = 0;
      for (let i = s * SR; i < Math.min(N, (s + 2) * SR); i++)
        e += out[0][i] ** 2;
      console.log(`${s}s RMS ${(10 * Math.log10(e / (2 * SR))).toFixed(1)}`);
    }
  };
  return { spicc, bass, pad, bell, kick, snare, hat, boom, whoosh, tick, save };
};
