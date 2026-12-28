import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  interpolateColors,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

loadFont({
  family: "Noto Sans KR",
  url: staticFile("fonts/NotoSansKR-VF.ttf"),
  weight: "100 900",
});

export type DataChartProps = {
  title: string;
  period: string;
  unit: string;
  bars: { label: string; value: number }[];
  /** 노란색으로 강조하고 마지막 콜아웃에 쓰는 막대의 순번(0부터) */
  highlightIndex: number;
  source: string;
  sound: boolean;
};

const NAVY = "#0E1B2E";
const BLUE = "#4F7DF7";
const YELLOW = "#FFD43B";
const MUTED = "#A9B9D6";

const PLOT = { left: 230, right: 1800, top: 330, bottom: 900 };
const BAR_WIDTH = 184;

/** 동작이 시작하는 시각(초). 120BPM 음악의 박자와 맞춰져 있다 */
const T = {
  dock: 1.35,
  axis: 1.7,
  bars: 2.25,
  line: 6.5,
  rank: 10,
  badges: 11.5,
  fill: 13.35,
} as const;

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
const settle = Easing.bezier(0.16, 1, 0.3, 1);
const glide = Easing.bezier(0.65, 0, 0.25, 1);

/** delay초부터 seconds초 동안 0→1로 진행하는 값을 만든다 */
const useTimeline = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (delay: number, seconds: number, easing = settle) =>
    interpolate(frame, [delay * fps, (delay + seconds) * fps], [0, 1], {
      ...clamp,
      easing,
    });
};

/** 최대값을 담는 깔끔한 눈금 간격 (1·2·2.5·5·10 단위) */
const niceStep = (max: number) => {
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const unit = [1, 2, 2.5, 5, 10].find((u) => u * pow >= raw) ?? 10;
  return unit * pow;
};

const format = (n: number) => n.toLocaleString("ko-KR");

/** 큰 제목으로 시작해 왼쪽 위로 자리를 옮긴 뒤 차트 제목으로 남는다 */
const Title: React.FC<{ children: string }> = ({ children }) => {
  const at = useTimeline();
  const enter = at(0.15, 0.9);
  const dock = at(T.dock, 0.9, glide);
  return (
    <div
      style={{
        position: "absolute",
        left: 120,
        top: 0,
        fontSize: 168,
        fontWeight: 900,
        lineHeight: 1.25,
        letterSpacing: "-0.035em",
        whiteSpace: "nowrap",
        overflow: "hidden",
        transformOrigin: "0 0",
        translate: `0 ${interpolate(dock, [0, 1], [388, 64])}px`,
        scale: String(interpolate(dock, [0, 1], [1, 0.43])),
      }}
    >
      <div style={{ translate: `0 ${(1 - enter) * 110}%` }}>{children}</div>
    </div>
  );
};

/** 제목 아래 설명. 장면마다 지금 무엇을 보는지 알려 준다 */
const Subtitle: React.FC<{ from: number; to: number; children: string }> = ({
  from,
  to,
  children,
}) => {
  const at = useTimeline();
  const enter = at(from, 0.6);
  const leave = at(to, 0.35, Easing.in(Easing.quad));
  if (enter === 0 || leave === 1) {
    return null;
  }
  return (
    <div
      style={{
        position: "absolute",
        left: 122,
        top: 164,
        height: 60,
        overflow: "hidden",
        fontSize: 40,
        fontWeight: 500,
        lineHeight: "60px",
        color: MUTED,
        whiteSpace: "nowrap",
      }}
    >
      <div style={{ translate: `0 ${(1 - enter) * 100 - leave * 100}%` }}>
        {children}
      </div>
    </div>
  );
};

const Axis: React.FC<{ step: number; toY: (v: number) => number }> = ({
  step,
  toY,
}) => {
  const at = useTimeline();
  return (
    <>
      {[0, 1, 2, 3, 4].map((k) => {
        const p = at(T.axis + k * 0.07, 0.8, glide);
        return (
          <div key={k}>
            <div
              style={{
                position: "absolute",
                left: PLOT.left,
                top: toY(k * step) - (k === 0 ? 0 : 1),
                width: (PLOT.right - PLOT.left) * p,
                height: k === 0 ? 3 : 2,
                backgroundColor: k === 0 ? "#6B7FA5" : "#22334F",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 120,
                width: 84,
                top: toY(k * step) - 21,
                textAlign: "right",
                fontSize: 30,
                lineHeight: "42px",
                fontWeight: 500,
                fontVariantNumeric: "tabular-nums",
                color: MUTED,
                opacity: p,
              }}
            >
              {format(k * step)}
            </div>
          </div>
        );
      })}
    </>
  );
};

export const DataChart: React.FC<DataChartProps> = ({
  title,
  period,
  unit,
  bars,
  highlightIndex,
  source,
  sound,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const at = useTimeline();

  const max = Math.max(...bars.map((b) => b.value));
  const step = niceStep(max);
  const axisMax = Math.max(step * 4, max);
  const toY = (v: number) =>
    PLOT.bottom - (v / axisMax) * (PLOT.bottom - PLOT.top);
  const slot = (PLOT.right - PLOT.left) / bars.length;
  const slotX = (i: number) => PLOT.left + slot * (i + 0.5);

  // 값이 큰 순서. 같은 값이면 앞선 달이 먼저 온다
  const order = bars
    .map((_, i) => i)
    .sort((a, b) => bars[b].value - bars[a].value || a - b);
  const rankOf = (i: number) => order.indexOf(i);

  const last = bars.length - 1;
  const lineEnd = T.line + last * 0.5;
  // 선은 각 점을 정확히 반 초마다 지난다 (음악의 한 박)
  const head = interpolate(frame / fps, [T.line, lineEnd], [0, last], clamp);
  const lineOut = at(T.rank - 0.45, 0.45, Easing.in(Easing.quad));
  const lineMode = at(T.line - 0.6, 0.6, glide) * (1 - lineOut);

  const barStart = (i: number) =>
    T.bars + i * 0.5 + (i === highlightIndex && i === last ? 0.5 : 0);

  const points = bars.map((b, i) => ({ x: slotX(i), y: toY(b.value) }));
  const seg = Math.min(Math.floor(head), last - 1);
  const tip = {
    x: interpolate(head, [seg, seg + 1], [points[seg].x, points[seg + 1].x]),
    y: interpolate(head, [seg, seg + 1], [points[seg].y, points[seg + 1].y]),
  };
  const path = [...points.slice(0, seg + 1), tip]
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");

  const hero = bars[highlightIndex];
  const heroText = `${hero.label} ${format(hero.value)}${unit}`;
  // 글자 폭을 어림해 긴 숫자와 단위도 화면 안에 들어가게 줄인다
  const heroUnits = [...heroText].reduce(
    (sum, ch) => sum + (ch === " " ? 0.2 : /[\d,]/.test(ch) ? 0.56 : 0.87),
    0,
  );
  const heroX = slotX(rankOf(highlightIndex)) - BAR_WIDTH / 2;
  const fill = at(T.fill, 0.75, glide);
  const word = at(T.fill + 0.42, 0.8);
  const note = at(T.fill + 0.7, 0.7);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: NAVY,
        backgroundImage:
          "radial-gradient(1500px 900px at 72% 40%, #182C4B 0%, rgba(14,27,46,0) 72%)",
        color: "#FFFFFF",
        fontFamily: "Noto Sans KR",
        wordBreak: "keep-all",
      }}
    >
      <Title>{title}</Title>
      <div
        style={{
          position: "absolute",
          left: 124,
          top: 620,
          fontSize: 56,
          fontWeight: 500,
          color: MUTED,
          opacity: at(0.55, 0.6) * (1 - at(T.dock - 0.05, 0.3)),
        }}
      >
        {period} · 단위: {unit}
      </div>
      <Subtitle from={T.dock + 0.55} to={T.line - 0.7}>
        {`${period} · 단위: ${unit}`}
      </Subtitle>
      <Subtitle from={T.line - 0.35} to={T.rank - 0.45}>
        {`전월보다 늘고 줄어든 수 · 단위: ${unit}`}
      </Subtitle>
      <Subtitle from={T.rank - 0.1} to={T.fill + 1}>
        {`많은 순서로 다시 보면 · 단위: ${unit}`}
      </Subtitle>

      <Axis step={step} toY={toY} />

      {bars.map((bar, i) => {
        const on = i === highlightIndex;
        const start = barStart(i);
        const p = at(start, 0.75);
        const rank = rankOf(i);
        const move = at(T.rank + rank * 0.07, 1.15, glide);
        const x = interpolate(move, [0, 1], [slotX(i), slotX(rank)]);
        const top = toY(bar.value * p);
        const badge = at(T.badges + (last - rank) * 0.2 - 0.05, 0.5);
        const ink = on ? NAVY : "#FFFFFF";
        return (
          <div
            key={bar.label}
            style={{
              position: "absolute",
              left: x - slot / 2,
              width: slot,
              top: 0,
              height: "100%",
              // 자리를 바꿀 때 큰 막대가 앞으로 지나간다
              zIndex: 10 - rank,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: (slot - BAR_WIDTH) / 2,
                width: BAR_WIDTH,
                top,
                height: PLOT.bottom - top,
                borderRadius: "8px 8px 0 0",
                // 겹쳐 지나갈 때 막대 사이를 구분하는 테두리
                boxShadow: `-4px 0 0 ${NAVY}, 4px 0 0 ${NAVY}, 0 -4px 0 ${NAVY}`,
                // 선을 그리는 동안 강조하지 않은 막대는 배경 쪽으로 물러난다
                backgroundColor: interpolateColors(
                  lineMode,
                  [0, 1],
                  on ? [YELLOW, YELLOW] : [BLUE, "#263F78"],
                ),
              }}
            >
              <div
                style={{
                  position: "absolute",
                  bottom: 22,
                  width: "100%",
                  overflow: "hidden",
                  textAlign: "center",
                  fontSize: 46,
                  lineHeight: "60px",
                  fontWeight: 800,
                  color: ink,
                }}
              >
                <div style={{ translate: `0 ${(1 - badge) * 110}%` }}>
                  {rank + 1}위
                </div>
              </div>
            </div>
            <div
              style={{
                position: "absolute",
                width: "100%",
                top: top - 88 - lineMode * 30,
                textAlign: "center",
                fontSize: 66,
                lineHeight: "80px",
                fontWeight: 900,
                letterSpacing: "-0.02em",
                fontVariantNumeric: "tabular-nums",
                textShadow: `0 0 8px ${NAVY}, 0 0 8px ${NAVY}, 0 0 8px ${NAVY}`,
                opacity: at(start, 0.2),
              }}
            >
              {format(Math.round(bar.value * p))}
            </div>
            <div
              style={{
                position: "absolute",
                width: "100%",
                top: PLOT.bottom + 14,
                textAlign: "center",
                fontSize: 44,
                lineHeight: "58px",
                fontWeight: on ? 800 : 600,
                color: on ? "#FFFFFF" : MUTED,
                // 서로 스쳐 지나가는 동안 글자가 겹치지 않게 잠시 비운다
                opacity:
                  at(start - 0.25, 0.4) *
                  interpolate(move, [0, 0.12, 0.88, 1], [1, 0, 0, 1], clamp),
              }}
            >
              {bar.label}
            </div>
          </div>
        );
      })}

      <svg
        width={width}
        height={height}
        style={{
          position: "absolute",
          zIndex: 20,
          opacity: 1 - lineOut,
          visibility: frame / fps < T.line - 0.2 ? "hidden" : "visible",
        }}
      >
        <path
          d={path}
          fill="none"
          stroke={NAVY}
          strokeWidth={18}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={at(T.line - 0.1, 0.1)}
        />
        <path
          d={path}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={8}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={at(T.line - 0.1, 0.1)}
        />
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={15 * at(T.line + i * 0.5 - 0.06, 0.4)}
            fill={i === highlightIndex ? YELLOW : BLUE}
            stroke="#FFFFFF"
            strokeWidth={6}
            opacity={head >= i - 0.12 ? 1 : 0}
          />
        ))}
      </svg>
      {points.slice(1).map((p, k) => {
        const prev = points[k];
        const diff = bars[k + 1].value - bars[k].value;
        const show = at(T.line + (k + 1) * 0.5, 0.5);
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              zIndex: 21,
              left: (prev.x + p.x) / 2 - 65,
              width: 130,
              top: (prev.y + p.y) / 2 + 40 + (1 - show) * 22,
              textAlign: "center",
              fontSize: 46,
              lineHeight: "60px",
              fontWeight: 800,
              fontVariantNumeric: "tabular-nums",
              color: diff < 0 ? MUTED : "#FFFFFF",
              opacity: show * (1 - lineOut),
            }}
          >
            {diff > 0 ? "+" : diff < 0 ? "−" : "±"}
            {format(Math.abs(diff))}
          </div>
        );
      })}

      {/* 강조 막대가 그대로 커져 화면을 채운다 */}
      {fill > 0 ? (
        <AbsoluteFill
          style={{
            zIndex: 30,
            backgroundColor: YELLOW,
            color: NAVY,
            justifyContent: "center",
            clipPath: `inset(${toY(hero.value) * (1 - fill)}px ${
              (width - heroX - BAR_WIDTH) * (1 - fill)
            }px ${(height - PLOT.bottom) * (1 - fill)}px ${heroX * (1 - fill)}px)`,
          }}
        >
          <div style={{ padding: "0 120px 60px" }}>
            <div
              style={{
                overflow: "hidden",
                fontSize: Math.min(380, 1660 / heroUnits),
                fontWeight: 900,
                lineHeight: 1.22,
                letterSpacing: "-0.05em",
                whiteSpace: "nowrap",
              }}
            >
              <div style={{ translate: `0 ${(1 - word) * 105}%` }}>
                {heroText}
              </div>
            </div>
            <div
              style={{
                marginTop: 8,
                marginLeft: 14,
                fontSize: 64,
                fontWeight: 700,
                opacity: note,
                translate: `0 ${(1 - note) * 28}px`,
              }}
            >
              {hero.value === max
                ? title.includes("신규 구독자")
                  ? `${period} 중 신규 구독자가 가장 많았던 달`
                  : `${period} 중 가장 높았던 달`
                : title}
            </div>
          </div>
        </AbsoluteFill>
      ) : null}

      <div
        style={{
          position: "absolute",
          zIndex: 40,
          left: 122,
          bottom: 56,
          fontSize: 30,
          lineHeight: "42px",
          fontWeight: 500,
          color: interpolateColors(fill, [0.4, 0.7], [MUTED, NAVY]),
          opacity: at(0.7, 0.6),
        }}
      >
        출처 · {source}
      </div>

      <AbsoluteFill
        style={{
          zIndex: 50,
          backgroundColor: NAVY,
          opacity: interpolate(
            frame,
            [0, 0.2 * fps, durationInFrames - 0.3 * fps, durationInFrames - 1],
            [1, 0, 0, 1],
            clamp,
          ),
        }}
      />
      {sound ? <Audio src={staticFile("audio/chart-theme.wav")} /> : null}
    </AbsoluteFill>
  );
};
