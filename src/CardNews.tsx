import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { Fragment } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CARD_FRAMES, FADE_FRAMES } from "./card-news-timing";

loadFont({
  family: "Noto Sans KR",
  url: staticFile("fonts/NotoSansKR-VF.ttf"),
  weight: "100 900",
});

export type Slide = {
  /** 줄바꿈은 \n 으로 넣는다 */
  title: string;
  bullets: string[];
  /** 카드에 그릴 그림. clock은 표지, share는 마무리용 배치다 */
  visual: "clock" | "desk" | "timer" | "note" | "calendar" | "share";
};

export type CardNewsProps = {
  slides: Slide[];
  sound: boolean;
};

const PAPER = "#F8F7F3";
const BLUE = "#2138C8";
const YELLOW = "#FFD23F";
const CORAL = "#F0583C";
const PALE = "#D5DCEE";
const INK = "#161C3A";

const THEME: Record<
  Slide["visual"],
  { bg: string; fg: string; accent: string; check: string }
> = {
  clock: { bg: BLUE, fg: PAPER, accent: YELLOW, check: INK },
  desk: { bg: PAPER, fg: INK, accent: BLUE, check: PAPER },
  timer: { bg: YELLOW, fg: INK, accent: INK, check: YELLOW },
  note: { bg: PAPER, fg: INK, accent: BLUE, check: PAPER },
  calendar: { bg: PALE, fg: INK, accent: BLUE, check: PAPER },
  share: { bg: BLUE, fg: PAPER, accent: YELLOW, check: INK },
};

const settle = Easing.bezier(0.16, 1, 0.3, 1);
const glide = Easing.bezier(0.65, 0, 0.25, 1);
const land = Easing.bezier(0.3, 1.5, 0.5, 1);

/** 카드 안에서 delay초부터 seconds초 동안 0→1로 진행하는 값을 만든다 */
const useTimeline = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (delay: number, seconds: number, easing = settle) =>
    interpolate(frame, [delay * fps, (delay + seconds) * fps], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing,
    });
};

/** 12시 방향을 0도로 하는 시계 방향 좌표 */
const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
};

/** 부채꼴. 20분은 한 시간의 3분의 1이라 정확히 120도다 */
const Sector: React.FC<{
  cx: number;
  cy: number;
  r: number;
  deg: number;
  fill: string;
}> = ({ cx, cy, r, deg, fill }) => {
  if (deg <= 0.1) {
    return null;
  }
  const [x0, y0] = polar(cx, cy, r, 0);
  const [x1, y1] = polar(cx, cy, r, deg);
  return (
    <path
      d={`M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${deg > 180 ? 1 : 0} 1 ${x1} ${y1} Z`}
      fill={fill}
    />
  );
};

const Dial: React.FC<{
  cx: number;
  cy: number;
  r: number;
  minutes: number;
  wedge: string;
}> = ({ cx, cy, r, minutes, wedge }) => {
  const deg = minutes * 6;
  const [hx, hy] = polar(cx, cy, r * 0.8, deg);
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill={PAPER} />
      <Sector cx={cx} cy={cy} r={r * 0.8} deg={deg} fill={wedge} />
      {Array.from({ length: 12 }, (_, i) => {
        const [x0, y0] = polar(cx, cy, r * 0.93, i * 30);
        const [x1, y1] = polar(cx, cy, r * (i % 3 ? 0.88 : 0.84), i * 30);
        return (
          <line
            key={i}
            x1={x0}
            y1={y0}
            x2={x1}
            y2={y1}
            stroke={INK}
            strokeWidth={i % 3 ? 6 : 11}
          />
        );
      })}
      <line
        x1={cx}
        y1={cy}
        x2={hx}
        y2={hy}
        stroke={INK}
        strokeWidth={13}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r={r * 0.065} fill={INK} />
    </>
  );
};

const Clock: React.FC = () => {
  const at = useTimeline();
  return (
    <Dial
      cx={790}
      cy={856}
      r={330}
      minutes={20 * at(0.2, 1.5, glide)}
      wedge={YELLOW}
    />
  );
};

const Desk: React.FC = () => {
  const at = useTimeline();
  const light = at(0.75, 0.3);
  const gone = (i: number) =>
    -620 * at(1.05 + i * 0.1, 0.75, Easing.bezier(0.6, -0.2, 0.5, 1));
  const rise = at(0.25, 0.7);
  return (
    <g transform={`translate(0 ${(1 - rise) * 160})`}>
      <polygon
        points="752,606 452,906 1044,906"
        fill={YELLOW}
        opacity={light}
      />
      {/* 치워지는 물건들 */}
      <g transform={`translate(${gone(2)} 0)`}>
        <rect x={372} y={790} width={62} height={116} fill={INK} rx={8} />
      </g>
      <g transform={`translate(${gone(1)} 0)`}>
        <circle
          cx={332}
          cy={852}
          r={30}
          fill="none"
          stroke={CORAL}
          strokeWidth={14}
        />
        <rect x={232} y={796} width={98} height={110} fill={CORAL} />
      </g>
      <g transform={`translate(${gone(0)} 0)`}>
        <rect x={60} y={862} width={150} height={44} fill={BLUE} />
        <rect x={76} y={818} width={134} height={44} fill="#9FB0DC" />
        <rect x={64} y={774} width={128} height={44} fill={INK} />
      </g>
      {/* 스탠드 */}
      <line x1={952} y1={906} x2={952} y2={660} stroke={INK} strokeWidth={14} />
      <line
        x1={952}
        y1={666}
        x2={780}
        y2={560}
        stroke={INK}
        strokeWidth={14}
        strokeLinecap="round"
      />
      <rect x={892} y={888} width={120} height={18} fill={INK} />
      <path d="M 662 610 A 92 92 0 0 1 846 610 Z" fill={CORAL} />
      {/* 한 권만 남는 책 */}
      <polygon
        points="742,896 742,836 602,812 602,872"
        fill={PAPER}
        stroke={INK}
        strokeWidth={8}
        strokeLinejoin="round"
      />
      <polygon
        points="742,896 742,836 882,812 882,872"
        fill={PAPER}
        stroke={INK}
        strokeWidth={8}
        strokeLinejoin="round"
      />
      <rect x={0} y={906} width={1080} height={340} fill={BLUE} />
    </g>
  );
};

const Timer: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = useTimeline();
  const enter = at(0.2, 0.8);
  const left = 20 * (1 - at(0.75, 1.15, Easing.inOut(Easing.quad)));
  const t = frame / fps - 1.9;
  const ring = t > 0 ? Math.sin(t * 62) * 5 * Math.exp(-t / 0.28) : 0;
  return (
    <>
      <g
        transform={`translate(${(1 - enter) * 260} 0) rotate(${ring} 742 1010)`}
      >
        <rect x={712} y={490} width={60} height={60} fill={INK} />
        <rect x={672} y={468} width={140} height={34} fill={INK} />
        <circle cx={742} cy={784} r={264} fill={INK} />
        <Dial cx={742} cy={784} r={242} minutes={left} wedge={CORAL} />
      </g>
      <text
        x={66}
        y={940}
        fontSize={230}
        fontWeight={900}
        letterSpacing="-0.04em"
        fill={INK}
        opacity={at(0.3, 0.3)}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {Math.ceil(left - 0.001)}
        <tspan fontSize={100} dx={14}>
          분
        </tspan>
      </text>
    </>
  );
};

/** 손글씨처럼 이어지는 한 줄 */
const SCRIBBLE = Array.from({ length: 241 }, (_, i) => {
  const s = i / 240;
  const a = s * Math.PI * 2 * 11;
  const tall = 25 + 15 * Math.sin(s * 23) + 9 * Math.sin(s * 51);
  return [
    268 + s * 450 + 17 * Math.sin(a),
    392 - tall * (0.5 - 0.5 * Math.cos(a)) * 1.5,
  ] as const;
});

const Note: React.FC = () => {
  const at = useTimeline();
  // 앞 카드의 글자가 사라진 뒤에 들어온다
  const enter = at(0.46, 0.6);
  const n = at(0.75, 1.3, Easing.inOut(Easing.sin)) * (SCRIBBLE.length - 1);
  const k = Math.floor(n);
  const next = SCRIBBLE[Math.min(k + 1, SCRIBBLE.length - 1)];
  const tip = [
    SCRIBBLE[k][0] + (next[0] - SCRIBBLE[k][0]) * (n - k),
    SCRIBBLE[k][1] + (next[1] - SCRIBBLE[k][1]) * (n - k),
  ];
  const d = [...SCRIBBLE.slice(0, k + 1), tip]
    .map((p) => p.join(" "))
    .join(" L ");
  return (
    <g transform={`translate(0 ${24 - (1 - enter) * 640}) rotate(-3 540 360)`}>
      <rect x={172} y={176} width={760} height={410} fill={BLUE} />
      <rect
        x={196}
        y={156}
        width={736}
        height={404}
        fill="#FFFFFF"
        stroke={INK}
        strokeWidth={8}
      />
      {[0, 1, 2, 3].map((i) => (
        <line
          key={i}
          x1={248}
          x2={880}
          y1={256 + i * 76}
          y2={256 + i * 76}
          stroke={PALE}
          strokeWidth={6}
        />
      ))}
      {n > 0 ? (
        <path
          d={`M ${d}`}
          fill="none"
          stroke={INK}
          strokeWidth={10}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
      <g
        transform={`translate(${tip[0]} ${tip[1]}) rotate(38)`}
        opacity={at(0.55, 0.2)}
      >
        <polygon points="0,0 -25,-62 25,-62" fill="#F3D9B0" />
        <polygon points="0,0 -9,-23 9,-23" fill={INK} />
        <rect x={-25} y={-202} width={50} height={140} fill={CORAL} />
        <rect x={-25} y={-230} width={50} height={28} fill={INK} />
      </g>
    </g>
  );
};

/** 하루를 놓쳐도 다음 날 다시 이어지는 기록 */
const MISSED = 5;
const DAYS = 12;

const Calendar: React.FC = () => {
  const at = useTimeline();
  // 앞 카드의 글자가 사라진 뒤에 들어온다
  const enter = at(0.46, 0.6);
  return (
    <g transform={`translate(0 ${(1 - enter) * 600})`}>
      <rect x={72} y={530} width={936} height={620} fill="#FFFFFF" />
      <rect x={72} y={530} width={936} height={66} fill={CORAL} />
      {[290, 790].map((x) => (
        <rect
          key={x}
          x={x - 13}
          y={496}
          width={26}
          height={72}
          rx={13}
          fill={INK}
        />
      ))}
      {Array.from({ length: 28 }, (_, i) => {
        const x = 156 + (i % 7) * 128;
        const y = 668 + Math.floor(i / 7) * 118;
        const p = at(0.8 + i * 0.11, 0.3, glide);
        const done = i < DAYS && i !== MISSED;
        const len = 2 * Math.PI * 45;
        return (
          <g key={i}>
            {done ? (
              <ellipse
                cx={x}
                cy={y}
                rx={48}
                ry={43}
                transform={`rotate(${-70 + ((i * 47) % 40)} ${x} ${y})`}
                fill={YELLOW}
                fillOpacity={p}
                stroke={INK}
                strokeWidth={8}
                strokeLinecap="round"
                strokeDasharray={`${len * 1.04} ${len * 2}`}
                strokeDashoffset={len * 1.04 * (1 - p)}
                strokeOpacity={p > 0 ? 1 : 0}
              />
            ) : null}
            <text
              x={x}
              y={y + 14}
              textAnchor="middle"
              fontSize={40}
              fontWeight={700}
              fill={INK}
              opacity={i === MISSED ? 1 - 0.6 * p : done ? 1 : 0.55}
            >
              {i + 1}
            </text>
          </g>
        );
      })}
    </g>
  );
};

const Share: React.FC = () => {
  const at = useTimeline();
  const a = at(0.55, 0.5, land);
  const b = at(0.7, 0.5, land);
  const fill = at(1.25, 0.3, glide);
  const lift = at(1.6, 0.45, glide);
  return (
    <>
      <g transform={`translate(372 800) scale(${a})`}>
        <circle r={142} fill={YELLOW} />
        <path
          d="M -44 -64 H 44 V 66 L 0 30 L -44 66 Z"
          fill={INK}
          fillOpacity={fill}
          stroke={INK}
          strokeWidth={13}
          strokeLinejoin="round"
        />
      </g>
      <g transform={`translate(708 800) scale(${b})`}>
        <circle r={142} fill={PAPER} />
        <g
          fill="none"
          stroke={INK}
          strokeWidth={13}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M -34 -10 H -58 V 66 H 58 V -10 H 34" />
          <g transform={`translate(0 ${-14 * Math.sin(Math.PI * lift)})`}>
            <path d="M 0 26 V -70 M -32 -40 L 0 -72 L 32 -40" />
          </g>
        </g>
      </g>
    </>
  );
};

const VISUAL: Record<Slide["visual"], React.FC> = {
  clock: Clock,
  desk: Desk,
  timer: Timer,
  note: Note,
  calendar: Calendar,
  share: Share,
};

const Line: React.FC<{
  delay: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ delay, style, children }) => {
  const at = useTimeline();
  return (
    <div style={{ overflow: "hidden", whiteSpace: "nowrap", ...style }}>
      <div style={{ translate: `0 ${(1 - at(delay, 0.6)) * 108}%` }}>
        {children}
      </div>
    </div>
  );
};

const Progress: React.FC<{
  index: number;
  total: number;
  accent: string;
  fg: string;
}> = ({ index, total, accent, fg }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: 72,
        right: 72,
        top: 54,
        display: "flex",
        gap: 12,
      }}
    >
      {Array.from({ length: total }, (_, i) => (
        <div key={i} style={{ position: "relative", flex: 1, height: 10 }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: fg,
              opacity: 0.18,
            }}
          />
          <div
            style={{
              height: "100%",
              position: "relative",
              backgroundColor: accent,
              width: `${i < index ? 100 : i === index ? Math.min(100, (100 * (frame + 1)) / (CARD_FRAMES - FADE_FRAMES)) : 0}%`,
            }}
          />
        </div>
      ))}
    </div>
  );
};

const Card: React.FC<{ slide: Slide; index: number; total: number }> = ({
  slide,
  index,
  total,
}) => {
  const at = useTimeline();
  const { bg, fg, accent, check } = THEME[slide.visual];
  const Visual = VISUAL[slide.visual];
  const lines = slide.title.split("\n");
  const cover = slide.visual === "clock";
  const closing = slide.visual === "share";
  const size = cover ? 178 : closing ? 184 : 104;
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <AbsoluteFill
      style={{
        backgroundColor: bg,
        color: fg,
        fontFamily: "Noto Sans KR",
        wordBreak: "keep-all",
      }}
    >
      <svg
        viewBox="0 0 1080 1080"
        style={{ position: "absolute", inset: 0 }}
        fontFamily="Noto Sans KR"
      >
        <Visual />
      </svg>
      <Progress index={index} total={total} accent={accent} fg={fg} />
      <div
        style={{
          position: "absolute",
          right: 72,
          top: 84,
          fontSize: 32,
          fontWeight: 700,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {pad(index + 1)} / {pad(total)}
      </div>
      <div
        style={{
          position: "absolute",
          left: 72,
          right: 72,
          top: slide.visual === "note" ? 648 : closing ? 262 : 132,
          textAlign: closing ? "center" : "left",
        }}
      >
        {lines.map((line, i) => (
          <Line
            key={i}
            // 표지는 첫 프레임부터 완성된 제목이 보이게 한다
            delay={cover ? -1 : 0.28 + i * 0.1}
            style={{
              marginLeft: cover ? -8 : 0,
              fontSize: size,
              fontWeight: 900,
              lineHeight: cover ? 1.2 : 1.32,
              letterSpacing: "-0.04em",
            }}
          >
            {line}
          </Line>
        ))}
        {closing ? (
          <div
            style={{
              height: 18,
              width: 760 * at(0.6, 0.7, glide),
              margin: "8px auto 0",
              backgroundColor: YELLOW,
            }}
          />
        ) : null}
        <div style={{ marginTop: 22 }}>
          {slide.bullets.map((b, i) => (
            <Line
              key={i}
              delay={0.45 + i * 0.14}
              style={{ fontSize: 48, fontWeight: 700, lineHeight: "76px" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <svg
                  viewBox="0 0 44 44"
                  width={44}
                  height={44}
                  style={{ flexShrink: 0 }}
                >
                  <circle cx={22} cy={22} r={22} fill={accent} />
                  <path
                    d="M12 23 L19 30 L32 15"
                    fill="none"
                    stroke={check}
                    strokeWidth={5}
                    pathLength={1}
                    strokeDasharray="1 1"
                    strokeDashoffset={1 - at(0.75 + i * 0.14, 0.3, glide)}
                  />
                </svg>
                {b}
              </div>
            </Line>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const CardNews: React.FC<CardNewsProps> = ({ slides, sound }) => (
  <AbsoluteFill>
    <TransitionSeries>
      {slides.map((slide, i) => (
        <Fragment key={i}>
          {i > 0 ? (
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({
                durationInFrames: FADE_FRAMES,
                easing: Easing.inOut(Easing.quad),
              })}
            />
          ) : null}
          <TransitionSeries.Sequence
            name={`카드 ${i + 1}`}
            durationInFrames={CARD_FRAMES}
          >
            <Card slide={slide} index={i} total={slides.length} />
          </TransitionSeries.Sequence>
        </Fragment>
      ))}
    </TransitionSeries>
    {sound ? <Audio src={staticFile("audio/cardnews-theme.wav")} /> : null}
  </AbsoluteFill>
);
