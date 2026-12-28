import { loadFont } from "@remotion/fonts";
import { measureText } from "@remotion/layout-utils";
import { Audio } from "@remotion/media";
import { useEffect, useMemo, useState } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from "remotion";

const FONT = "Noto Sans KR";
const fontReady = loadFont({
  family: FONT,
  url: staticFile("fonts/NotoSansKR-VF.ttf"),
  weight: "100 900",
});

export type ReelsCaptionProps = {
  hook: string[];
  /** 후킹 문구에서 노란 박스를 씌울 말 */
  hookHighlight: string;
  /** 띄어쓰기 단위로 한 단어씩 강조한다 */
  body: string;
  cta: string;
  sound: boolean;
};

const YELLOW = "#FFD43B";
const INK = "#0E1A2B";
const NIGHT = "#171436";
const W = 1080;
const H = 1920;
const TRACKING = "-0.03em";

/** 장면 시각(초). 120BPM 음악의 박자와 맞춰져 있다 */
const T = {
  solo: 3,
  phone: 6,
  mute: 8,
  poster: 10,
  cta: 13,
  end: 15,
} as const;

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
const settle = Easing.bezier(0.16, 1, 0.3, 1);
const glide = Easing.bezier(0.65, 0, 0.25, 1);
const ramp = (t: number, from: number, seconds: number, easing = settle) =>
  interpolate(t, [from, from + seconds], [0, 1], { ...clamp, easing });
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

type Rect = { x: number; y: number; w: number; h: number; r: number };
type Glyphs = { text: string; x: number; y: number; w: number; size: number };

const widthOf = (text: string, size: number) =>
  measureText({
    text,
    fontFamily: FONT,
    fontSize: size,
    fontWeight: 900,
    letterSpacing: TRACKING,
  }).width;

/** 글자 덩어리를 감싸는 노란 박스 */
const around = (g: Glyphs, padX = 0.13, height = 1.2): Rect => ({
  x: g.x - g.size * padX,
  y: g.y - (g.size * height) / 2,
  w: g.w + g.size * padX * 2,
  h: g.size * height,
  r: g.size * 0.14,
});

/** 단어들을 가운데 정렬된 줄로 나눈다 */
const flow = (words: string[], size: number, maxWidth: number, top: number) => {
  const space = size * 0.3;
  const lines: { text: string; w: number }[][] = [[]];
  for (const text of words) {
    const w = widthOf(text, size);
    const line = lines[lines.length - 1];
    const used = line.reduce((sum, g) => sum + g.w + space, 0);
    if (line.length > 0 && used + w > maxWidth) {
      lines.push([{ text, w }]);
    } else {
      line.push({ text, w });
    }
  }
  return lines.flatMap((line, row) => {
    const total = line.reduce((s, g) => s + g.w, 0) + space * (line.length - 1);
    let x = (W - total) / 2;
    return line.map((g): Glyphs => {
      const placed = { ...g, x, y: top + row * size * 1.34, size };
      x += g.w + space;
      return placed;
    });
  });
};

const buildLayout = (props: ReelsCaptionProps) => {
  const words = props.body.split(/\s+/).filter(Boolean);
  const n = words.length;
  const single = (text: string, max: number, y: number): Glyphs => {
    const size = Math.min(max, (820 / widthOf(text, 100)) * 100);
    const w = widthOf(text, size);
    return { text, x: (W - w) / 2, y, w, size };
  };

  // 강조할 말은 따로 떼어, 박스가 옆 글자에 닿지 않게 간격을 준다
  const target = props.hook.findIndex((l) => l.includes(props.hookHighlight));
  const pieces = props.hook.map((line, i) => {
    if (i !== target || !props.hookHighlight) {
      return [line];
    }
    const at = line.indexOf(props.hookHighlight);
    return [
      line.slice(0, at),
      props.hookHighlight,
      line.slice(at + props.hookHighlight.length),
    ].filter(Boolean);
  });
  const GAP = 0.14;
  const lineWidth = (parts: string[], size: number) =>
    parts.reduce((sum, part) => sum + widthOf(part, size), 0) +
    GAP * size * (parts.length - 1);
  const hookSize = Math.min(
    204,
    ...pieces.map((parts) => (860 / lineWidth(parts, 100)) * 100),
  );
  const hook = pieces.flatMap((parts, i) => {
    let x = (W - lineWidth(parts, hookSize)) / 2;
    const y = 930 + (i - (pieces.length - 1) / 2) * hookSize * 1.36;
    return parts.map((text): Glyphs => {
      const w = widthOf(text, hookSize);
      const g = { text, x, y, w, size: hookSize };
      x += w + GAP * hookSize;
      return g;
    });
  });
  const mark = hook.find((g) => g.text === props.hookHighlight) ?? hook[0];

  const solo = words.map((w) => single(w, 300, 930));
  const caption = flow(words, 150, 900, 1170);

  const sizes = words.map((w) =>
    Math.min((860 / widthOf(w, 100)) * 100, 1000 / n / 1.16),
  );
  const total = sizes.reduce((s, v) => s + v * 1.16, 0);
  let y = 930 - total / 2;
  const poster = words.map((text, i): Glyphs => {
    const size = sizes[i];
    const w = widthOf(text, size);
    y += size * 1.16;
    return { text, x: (W - w) / 2, y: y - size * 0.58, w, size };
  });
  const button = single(props.cta, 124, 1010);

  // 노란 박스가 들르는 자리와 시각
  const stops: { t: number; rect: Rect }[] = [
    { t: 0, rect: around(mark, 0.08) },
    ...solo.map((g, i) => ({
      t: T.solo + (i * (T.phone - T.solo)) / n,
      rect: around(g, 0.2, 1.36),
    })),
    ...[6.5, 8.25].flatMap((from) =>
      caption.map((g, i) => ({ t: from + (i * 1.5) / n, rect: around(g) })),
    ),
    ...poster.map((g, i) => ({
      t: T.poster + 0.25 + (i * 2.25) / n,
      rect: around(g, 0.09, 1.12),
    })),
    {
      t: T.cta,
      rect: {
        x: button.x - 90,
        y: button.y - 118,
        w: button.w + 180,
        h: 236,
        r: 118,
      },
    },
  ];
  return { hook, solo, caption, poster, button, stops, n };
};

type Layout = ReturnType<typeof buildLayout>;

/** 다음 자리로 미끄러지며, 박자에 정확히 도착한다 */
const pillAt = (stops: Layout["stops"], t: number): Rect => {
  let cur = stops[0].rect;
  for (const s of stops.slice(1)) {
    // 앞 가장자리가 먼저, 뒤 가장자리가 늦게 따라와 살짝 늘어난다
    const lead = ramp(t, s.t - 0.17, 0.27, glide);
    const trail = ramp(t, s.t - 0.12, 0.32, glide);
    const right = s.rect.x > cur.x;
    const down = s.rect.y > cur.y;
    const x0 = mix(cur.x, s.rect.x, right ? trail : lead);
    const x1 = mix(cur.x + cur.w, s.rect.x + s.rect.w, right ? lead : trail);
    const y0 = mix(cur.y, s.rect.y, down ? trail : lead);
    const y1 = mix(cur.y + cur.h, s.rect.y + s.rect.h, down ? lead : trail);
    cur = {
      x: x0,
      y: y0,
      w: x1 - x0,
      h: y1 - y0,
      r: mix(cur.r, s.rect.r, lead),
    };
  }
  return cur;
};

const Text: React.FC<{
  g: Glyphs;
  color: string;
  opacity?: number;
  dy?: number;
  shadow?: boolean;
}> = ({ g, color, opacity = 1, dy = 0, shadow }) => (
  <div
    style={{
      position: "absolute",
      left: g.x,
      // 한글 글자의 시각적 중심이 박스 가운데에 오도록 살짝 올린다
      top: g.y - g.size * 0.79,
      height: g.size * 1.5,
      lineHeight: `${g.size * 1.5}px`,
      fontSize: g.size,
      fontWeight: 900,
      letterSpacing: TRACKING,
      whiteSpace: "pre",
      color,
      opacity,
      translate: `0 ${dy}px`,
      textShadow: shadow ? "0 6px 26px rgba(0,0,0,0.45)" : undefined,
    }}
  >
    {g.text}
  </div>
);

/** 같은 글을 흰색으로 한 번, 노란 박스 안쪽에 남색으로 한 번 그린다 */
const Words: React.FC<{ layout: Layout; t: number; inside: boolean }> = ({
  layout,
  t,
  inside,
}) => {
  const color = inside ? INK : "#FFFFFF";
  const shadow = !inside;
  const hookOut = ramp(t, T.solo - 0.2, 0.2, Easing.in(Easing.quad));
  const captionIn = ramp(t, T.phone + 0.05, 0.4);
  const captionOut = ramp(t, T.poster - 0.12, 0.17, Easing.in(Easing.quad));
  const posterOut = ramp(t, T.cta - 0.2, 0.2, Easing.in(Easing.quad));
  const each = (T.phone - T.solo) / layout.n;
  return (
    <>
      {hookOut < 1
        ? layout.hook.map((g) => (
            <Text
              key={g.text}
              g={g}
              color={color}
              shadow={shadow}
              opacity={1 - hookOut}
              dy={-70 * hookOut}
            />
          ))
        : null}
      {inside
        ? layout.solo.map((g, i) => {
            const from = T.solo + i * each;
            const p = ramp(t, from - 0.08, 0.32);
            // 마지막 단어는 박스가 자막 자리로 떠날 때까지 남는다
            const until = i === layout.n - 1 ? T.phone + 0.48 : from + each;
            const q = ramp(t, until - 0.16, 0.18, Easing.in(Easing.quad));
            return p > 0 && q < 1 ? (
              <Text
                key={i}
                g={g}
                color={color}
                dy={(1 - p) * g.size * 1.1 - q * g.size * 1.2}
              />
            ) : null;
          })
        : null}
      {captionIn > 0 && captionOut < 1
        ? layout.caption.map((g, i) => (
            <Text
              key={i}
              g={g}
              color={color}
              shadow={shadow}
              opacity={captionIn * (1 - captionOut)}
              dy={(1 - captionIn) * 60}
            />
          ))
        : null}
      {t > T.poster - 0.1 && posterOut < 1
        ? layout.poster.map((g, i) => {
            const p = ramp(t, T.poster - 0.05 + i * 0.08, 0.6);
            return (
              <Text
                key={i}
                g={g}
                color={color}
                shadow={shadow}
                opacity={p * (1 - posterOut)}
                dy={(1 - p) * 120 - posterOut * 70}
              />
            );
          })
        : null}
      {inside && t > T.cta - 0.05 ? (
        <Text
          g={layout.button}
          color={color}
          dy={(1 - ramp(t, T.cta, 0.45)) * 150}
        />
      ) : null}
    </>
  );
};

/** 15초 주기로 제자리에 돌아와 반복 재생이 매끄럽다 */
const Glow: React.FC<{ t: number; outside?: boolean }> = ({ t, outside }) => {
  const a = (t / T.end) * Math.PI * 2;
  const x = 50 + 32 * Math.cos(a);
  const y = 38 + 20 * Math.sin(a);
  return (
    <AbsoluteFill
      style={{
        backgroundColor: outside ? "#0B0920" : NIGHT,
        backgroundImage: outside
          ? `radial-gradient(900px 900px at ${100 - x}% ${y}%, #3A2C86 0%, rgba(11,9,32,0) 100%)`
          : `radial-gradient(1000px 1100px at ${x}% ${y}%, #5038A8 0%, rgba(80,56,168,0) 100%), radial-gradient(900px 1000px at ${100 - x}% ${112 - y}%, #1F3F86 0%, rgba(31,63,134,0) 100%)`,
      }}
    />
  );
};

/** 단어가 박자에 도착할 때마다 노란 박스에서 퍼지는 테두리 */
const Ripples: React.FC<{ stops: Layout["stops"]; t: number }> = ({
  stops,
  t,
}) => (
  <>
    {stops.slice(1).map((s, i) => {
      const p = ramp(t, s.t + 0.06, 0.7, Easing.out(Easing.cubic));
      if (p === 0 || p === 1) {
        return null;
      }
      const g = p * 90;
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: s.rect.x - g,
            top: s.rect.y - g,
            width: s.rect.w + g * 2,
            height: s.rect.h + g * 2,
            boxSizing: "border-box",
            borderRadius: s.rect.r + g,
            border: `${8 * (1 - p)}px solid ${YELLOW}`,
            opacity: 0.6 * (1 - p),
          }}
        />
      );
    })}
  </>
);

const HookTimer: React.FC<{ t: number }> = ({ t }) => {
  const out = ramp(t, T.solo - 0.2, 0.2);
  if (out === 1) {
    return null;
  }
  const beat = Math.min(2, Math.floor(t));
  const swap = t < 1 ? 1 : ramp(t, beat, 0.4);
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 330,
          width: "100%",
          height: 1200,
          lineHeight: "1200px",
          textAlign: "center",
          fontSize: 1250,
          fontWeight: 900,
          color: "#FFFFFF",
          opacity: 0.08 * swap * (1 - out),
          scale: String(1.12 - 0.12 * swap),
        }}
      >
        {3 - beat}
      </div>
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 1290,
          width: 860,
          height: 18,
          borderRadius: 9,
          backgroundColor: "rgba(255,255,255,0.18)",
          opacity: 1 - out,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${100 * (1 - Math.min(1, t / T.solo))}%`,
            borderRadius: 9,
            backgroundColor: YELLOW,
          }}
        />
      </div>
    </>
  );
};

/** 음소거가 되면 파형은 멈추지만 자막은 계속 읽힌다 */
const SoundWave: React.FC<{ t: number }> = ({ t }) => {
  const show = ramp(t, T.phone + 0.2, 0.5) * (1 - ramp(t, T.poster - 0.2, 0.2));
  if (show === 0) {
    return null;
  }
  const mute =
    ramp(t, T.mute - 0.1, 0.22, glide) *
    (1 - ramp(t, T.poster - 0.3, 0.2, glide));
  const hit =
    1 + 0.16 * Math.sin(Math.PI * ramp(t, T.mute - 0.1, 0.4, Easing.linear));
  return (
    <div style={{ opacity: show }}>
      <svg
        viewBox="0 0 100 100"
        width={230}
        height={230}
        style={{
          position: "absolute",
          left: 425,
          top: 400,
          scale: String(hit),
        }}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 38 H30 L52 20 V80 L30 62 H14 Z" fill="#FFFFFF" />
        <g opacity={1 - mute}>
          <path d="M65 37 Q74 50 65 63" />
          <path d="M77 26 Q93 50 77 74" />
        </g>
        <g opacity={mute}>
          <path d="M67 39 L89 61" />
          <path d="M89 39 L67 61" />
        </g>
      </svg>
      {Array.from({ length: 25 }, (_, i) => {
        const swell = Math.exp(-(((i - 12) / 8) ** 2));
        const wave =
          0.5 +
          0.28 * Math.sin(t * 11 + i * 0.9) +
          0.22 * Math.sin(t * 17 - i * 1.7);
        const h = 14 + 230 * swell * wave * (1 - mute);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 120 + i * 34.2,
              top: 850 - h / 2,
              width: 16,
              height: h,
              borderRadius: 8,
              backgroundColor: "#FFFFFF",
              opacity: 1 - 0.55 * mute,
            }}
          />
        );
      })}
    </div>
  );
};

const CtaIcons: React.FC<{ t: number }> = ({ t }) => {
  const save = ramp(t, T.cta + 0.5, 0.3, glide);
  const follow = ramp(t, T.cta + 1, 0.3, glide);
  const item = (delay: number, done: number): React.CSSProperties => {
    const p = ramp(t, T.cta + delay, 0.5);
    return {
      opacity: p,
      translate: `0 ${(1 - p) * 60}px`,
      scale: String(1 + 0.18 * Math.sin(Math.PI * done)),
    };
  };
  if (t < T.cta) {
    return null;
  }
  return (
    <div
      style={{
        position: "absolute",
        top: 570,
        width: "100%",
        display: "flex",
        justifyContent: "center",
        gap: 130,
      }}
    >
      <svg
        viewBox="0 0 100 100"
        width={210}
        height={210}
        style={item(0.05, save)}
      >
        <path
          d="M26 14 H74 V86 L50 66 L26 86 Z"
          fill={YELLOW}
          fillOpacity={save}
          stroke={save > 0.5 ? YELLOW : "#FFFFFF"}
          strokeWidth={7}
          strokeLinejoin="round"
        />
      </svg>
      <svg
        viewBox="0 0 100 100"
        width={210}
        height={210}
        style={item(0.15, follow)}
        fill="none"
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx={42} cy={32} r={17} stroke="#FFFFFF" />
        <path d="M12 84 Q14 58 42 58 Q56 58 64 66" stroke="#FFFFFF" />
        <path d="M80 62 V88 M67 75 H93" stroke="#FFFFFF" opacity={1 - follow} />
        <path d="M66 76 L76 86 L94 65" stroke={YELLOW} opacity={follow} />
      </svg>
    </div>
  );
};

const Stage: React.FC<{ layout: Layout; t: number }> = ({ layout, t }) => {
  const pill = pillAt(layout.stops, t);
  // 버튼이 된 뒤에는 박자(0.5초)마다 한 번씩 두근거린다
  const pulse =
    t > T.cta + 0.4 ? 0.045 * Math.exp(-((t - T.cta) % 0.5) / 0.14) : 0;
  return (
    <AbsoluteFill>
      <Glow t={t} />
      <HookTimer t={t} />
      <SoundWave t={t} />
      <CtaIcons t={t} />
      <Ripples stops={layout.stops} t={t} />
      <Words layout={layout} t={t} inside={false} />
      <AbsoluteFill
        style={{
          scale: String(1 + pulse),
          transformOrigin: `${pill.x + pill.w / 2}px ${pill.y + pill.h / 2}px`,
        }}
      >
        <AbsoluteFill
          style={{
            backgroundColor: YELLOW,
            clipPath: `inset(${pill.y}px ${W - pill.x - pill.w}px ${H - pill.y - pill.h}px ${pill.x}px round ${pill.r}px)`,
          }}
        >
          <Words layout={layout} t={t} inside />
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const ReelsCaption: React.FC<ReelsCaptionProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("글꼴을 불러오는 중"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    fontReady.then(() => setReady(true)).catch(cancelRender);
  }, [cancelRender]);
  useEffect(() => {
    if (ready) {
      continueRender(handle);
    }
  }, [ready, handle, continueRender]);
  const layout = useMemo(
    () => (ready ? buildLayout(props) : null),
    [ready, props],
  );
  const t = frame / fps;

  // 화면 전체가 휴대폰 속 화면으로 물러났다가 다시 다가온다
  const back =
    ramp(t, T.phone - 0.1, 0.85, glide) *
    (1 - ramp(t, T.poster - 0.5, 0.65, glide));
  const sway = interpolate(t, [T.phone, T.poster], [-17, 13], clamp) * back;

  return (
    <AbsoluteFill style={{ backgroundColor: NIGHT, fontFamily: FONT }}>
      {layout ? (
        <>
          {back > 0 ? <Glow t={t} outside /> : null}
          <AbsoluteFill style={{ perspective: 2600 }}>
            <AbsoluteFill
              style={{
                transform: `translateY(${-30 * back}px) scale(${1 - 0.33 * back}) rotateX(${4 * back}deg) rotateY(${sway}deg)`,
              }}
            >
              {back > 0 ? (
                <div
                  style={{
                    position: "absolute",
                    inset: -30,
                    borderRadius: 130,
                    backgroundColor: "#06050F",
                    boxShadow:
                      "0 0 0 6px #6A60B8, 0 90px 160px 10px rgba(0,0,0,0.55)",
                  }}
                />
              ) : null}
              <AbsoluteFill
                style={{
                  borderRadius: 104 * Math.min(1, back * 4),
                  overflow: "hidden",
                }}
              >
                <Stage layout={layout} t={t} />
                {back > 0 ? (
                  <div
                    style={{
                      position: "absolute",
                      left: W / 2 - 150,
                      top: 44,
                      width: 300,
                      height: 76,
                      borderRadius: 38,
                      backgroundColor: "#06050F",
                      opacity: back,
                    }}
                  />
                ) : null}
              </AbsoluteFill>
            </AbsoluteFill>
          </AbsoluteFill>
        </>
      ) : null}
      {props.sound ? <Audio src={staticFile("audio/reels-theme.wav")} /> : null}
    </AbsoluteFill>
  );
};
