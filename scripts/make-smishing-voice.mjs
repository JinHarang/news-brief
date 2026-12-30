// 스미싱 예방 영상 내레이션. src/smishing-captions.ts의 자막을 같은 시각에 읽는다.
// 자막 문구나 시간을 바꾸면 다시 실행한다. 인터넷과 edge-tts가 필요하다.
// 준비: pip install edge-tts (다른 파이썬을 쓰려면 환경 변수 PYTHON에 경로)
// 실행: node scripts/make-smishing-voice.mjs
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const VOICE = "ko-KR-SunHiNeural";
const RATE = "+18%";
const SR = 48000;
const run = promisify(execFile);

// src의 확장자 없는 import를 노드에서도 읽는다
registerHooks({
  resolve: (id, context, next) =>
    next(/^\.\/smishing-\w+$/.test(id) ? `${id}.ts` : id, context),
});
const { SMISHING_CAPTIONS: lines } =
  await import("../src/smishing-captions.ts");
const { S } = await import("../src/smishing-timing.ts");

const dir = mkdtempSync(join(tmpdir(), "smishing-voice-"));
try {
  const file = (i, ext) => join(dir, `${i}.${ext}`);
  const python = process.env.PYTHON ?? "python";
  for (let i = 0; i < lines.length; i += 6) {
    await Promise.all(
      lines
        .slice(i, i + 6)
        .map((l, k) =>
          run(python, [
            ...["-m", "edge_tts", "-v", VOICE, `--rate=${RATE}`],
            ...["-t", l.text, "--write-media", file(i + k, "mp3")],
          ]),
        ),
    );
  }
  const cli = fileURLToPath(
    new URL("../node_modules/@remotion/cli/remotion-cli.js", import.meta.url),
  );
  await run(process.execPath, [
    ...[cli, "ffmpeg", "-y", "-loglevel", "error"],
    ...lines.flatMap((_, i) => ["-i", file(i, "mp3")]),
    ...lines.flatMap((_, i) => [
      ...["-map", `${i}:a`, "-ar", String(SR), "-ac", "1"],
      ...["-c:a", "pcm_s16le", file(i, "wav")],
    ]),
  ]);

  const out = new Int16Array(S.total * SR);
  let late = 0;
  lines.forEach((l, i) => {
    const wav = readFileSync(file(i, "wav"));
    const start = wav.indexOf("data") + 8;
    const pcm = new Int16Array(
      wav.buffer.slice(
        wav.byteOffset + start,
        wav.byteOffset + start + ((wav.length - start) & ~1),
      ),
    );
    // 앞뒤 무음을 덜어 자막과 함께 시작하게 한다
    const loud = (v) => Math.abs(v) > 250;
    const a = Math.max(0, pcm.findIndex(loud) - 0.03 * SR);
    const b = Math.min(pcm.length, pcm.findLastIndex(loud) + 0.08 * SR);
    const at = Math.round((l.startMs / 1000 + 0.05) * SR);
    for (let k = a; k < b && at + k - a < out.length; k++) {
      const fade = Math.min(1, (k - a) / (0.01 * SR), (b - k) / (0.04 * SR));
      out[at + k - a] = Math.round(pcm[k] * fade);
    }
    const end = l.startMs / 1000 + 0.05 + (b - a) / SR;
    const over = end - l.endMs / 1000;
    if (over > 0) late++;
    console.log(
      `${(l.startMs / 1000).toFixed(2)}~${end.toFixed(2)}초 (자막 끝까지 ${(-over).toFixed(2)}초) ${l.text}`,
    );
  });

  const head = Buffer.alloc(44);
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + out.byteLength, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(SR, 24);
  head.writeUInt32LE(SR * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write("data", 36);
  head.writeUInt32LE(out.byteLength, 40);
  writeFileSync(
    new URL("../public/audio/smishing-voice.wav", import.meta.url),
    Buffer.concat([head, Buffer.from(out.buffer)]),
  );
  if (late) {
    console.error(
      `자막보다 길게 읽는 문장 ${late}개: 시간을 늘리거나 문구를 줄이세요`,
    );
    process.exitCode = 1;
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
