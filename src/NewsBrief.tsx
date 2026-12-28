import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Chip } from "./Chip";
import { NumberCounter } from "./number-counter.element";

loadFont({
  family: "Noto Sans KR",
  url: staticFile("fonts/NotoSansKR-VF.ttf"),
  weight: "100 900",
});

export type Stat = {
  label: string;
  prefix: string;
  value: number;
  unit: string;
  /** 카드 가운데 그림: 없음 / 상승선 / 한 달 중 집계된 날짜 */
  visual: "none" | "up" | "days";
};

export type NewsBriefProps = {
  title: string;
  dateLabel: string;
  headline: string[];
  subheadline: string;
  stats: Stat[];
  /** 전년 대비 증감률(%). 비교 막대는 전년을 100으로 두고 그린다. */
  growthPercent: number;
  sources: string[];
  sound: boolean;
  /** 왼쪽 위에 계속 보이는 안내. 비우면 나오지 않는다 */
  note?: string;
};

const NAVY = "#0B1526";
const RED = "#E0423A";
const PANEL = "#15243D";
const MUTED = "#B8C8E6";

/** 장면이 바뀌는 시각(초). 120BPM 음악의 마디 첫 박과 일치한다 */
const CUTS = { headline: 2, stats: 8, compare: 14, end: 20 } as const;
/** 와이프가 컷 앞뒤로 차지하는 시간(초) */
const HALF_WIPE = 0.4;

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
const settle = Easing.bezier(0.16, 1, 0.3, 1);
const glide = Easing.bezier(0.65, 0, 0.25, 1);

/** delay초부터 seconds초 동안 0→1로 진행하는 값 */
const useProgress = (delay: number, seconds: number, easing = settle) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return interpolate(frame, [delay * fps, (delay + seconds) * fps], [0, 1], {
    ...clamp,
    easing,
  });
};

/** 글줄이 보이지 않는 선 아래에서 밀려 올라온다 */
const MaskedLine: React.FC<{
  delay: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ delay, style, children }) => {
  const p = useProgress(delay, 0.95);
  return (
    <div style={{ overflow: "hidden", whiteSpace: "nowrap", ...style }}>
      <div style={{ translate: `0 ${(1 - p) * 110}%` }}>{children}</div>
    </div>
  );
};

export const Backdrop: React.FC<{ time: number }> = ({ time }) => (
  <AbsoluteFill
    style={{
      backgroundColor: NAVY,
      backgroundImage:
        "radial-gradient(1500px 1000px at 78% 38%, #1B335B 0%, rgba(11,21,38,0) 70%)",
      overflow: "hidden",
    }}
  >
    {[
      { x: 180, w: 120, v: 14, o: 0.05 },
      { x: 780, w: 260, v: 22, o: 0.035 },
      { x: 1420, w: 90, v: 32, o: 0.06 },
      { x: 1660, w: 210, v: 18, o: 0.04 },
    ].map((f) => (
      <div
        key={f.x}
        style={{
          position: "absolute",
          top: -100,
          height: 1280,
          left: 0,
          width: f.w,
          translate: `${f.x + f.v * (time - 12)}px 0`,
          rotate: "16deg",
          background:
            "linear-gradient(180deg, #9DB8EE, rgba(157,184,238,0) 85%)",
          opacity: f.o,
        }}
      />
    ))}
  </AbsoluteFill>
);

/** 기울어진 빨간 띠가 지나가며 다음 장면을 드러낸다 */
export const BandWipe: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const p = useProgress(0, HALF_WIPE * 2, glide);
  const slant = 310;
  const x = interpolate(p, [0, 1], [-160, 1920 + slant + 40]);
  const band = (from: number, to: number) =>
    `polygon(${x + from}px 0, ${x + to}px 0, ${x + to - slant}px 100%, ${x + from - slant}px 100%)`;
  const done = p === 1;
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          clipPath: done
            ? undefined
            : `polygon(-600px 0, ${x}px 0, ${x - slant}px 100%, -600px 100%)`,
        }}
      >
        {children}
      </AbsoluteFill>
      {done ? null : (
        <>
          <AbsoluteFill
            style={{ backgroundColor: RED, clipPath: band(-4, 110) }}
          />
          <AbsoluteFill
            style={{ backgroundColor: "#FFFFFF", clipPath: band(122, 134) }}
          />
        </>
      )}
    </AbsoluteFill>
  );
};

/** 오프닝 타이틀 판. 등장한 뒤 오른쪽 위로 날아가 채널 마크로 남는다 */
const TitlePlate: React.FC<{ title: string }> = ({ title }) => {
  const enter = useProgress(0.15, 0.6);
  const fly = useProgress(1.35, 0.95, glide);
  const glint = useProgress(0.75, 0.7, Easing.inOut(Easing.quad));
  return (
    <div
      style={{
        position: "absolute",
        left: 960,
        top: 500,
        // 곧은 선 대신 완만한 호를 그리며 이동한다
        translate: `calc(-50% + ${fly * 712}px) calc(-50% + ${fly * -408 - Math.sin(fly * Math.PI) * 40}px)`,
        scale: String(interpolate(fly, [0, 1], [1, 0.27])),
      }}
    >
      <div
        style={{
          position: "relative",
          padding: "34px 96px 44px",
          whiteSpace: "nowrap",
          fontSize: 176,
          fontWeight: 900,
          lineHeight: 1.2,
          letterSpacing: "-0.03em",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: RED,
            overflow: "hidden",
            clipPath: `polygon(70px 0, calc(70px + (100% - 70px) * ${enter}) 0, calc((100% - 70px) * ${enter}) 100%, 0 100%)`,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: -50,
              bottom: -50,
              width: 150,
              left: `${interpolate(glint, [0, 1], [-25, 115])}%`,
              rotate: "14deg",
              background:
                "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.38), rgba(255,255,255,0))",
            }}
          />
        </div>
        <div style={{ position: "relative", display: "flex" }}>
          {[...title].map((ch, i) => (
            <Letter key={i} delay={0.32 + i * 0.045}>
              {ch}
            </Letter>
          ))}
        </div>
      </div>
    </div>
  );
};

const Letter: React.FC<{ delay: number; children: string }> = ({
  delay,
  children,
}) => {
  const p = useProgress(delay, 0.6);
  return (
    <span style={{ overflow: "hidden", whiteSpace: "pre" }}>
      <span
        style={{ display: "inline-block", translate: `0 ${(1 - p) * 105}%` }}
      >
        {children}
      </span>
    </span>
  );
};

const OpeningDate: React.FC<{ children: string }> = ({ children }) => {
  const p = useProgress(0.6, 0.6);
  const out = useProgress(1.3, 0.35, Easing.in(Easing.quad));
  return (
    <div
      style={{
        position: "absolute",
        top: 690,
        width: "100%",
        textAlign: "center",
        fontSize: 52,
        fontWeight: 500,
        color: MUTED,
        opacity: p * (1 - out),
        translate: `0 ${(1 - p) * 26}px`,
      }}
    >
      {children}
    </div>
  );
};

const Headline: React.FC<{
  dateLabel: string;
  headline: string[];
  subheadline: string;
}> = ({ dateLabel, headline, subheadline }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const chip = useProgress(1.5, 1.6);
  const rule = useProgress(CUTS.headline + 0.75, 0.9);
  const time = frame / fps;
  return (
    <AbsoluteFill>
      <Backdrop time={time} />
      <AbsoluteFill
        style={{
          opacity: chip,
          translate: `${(1 - chip) * 150}px ${(1 - chip) * 40}px`,
        }}
      >
        <Chip time={time} />
      </AbsoluteFill>
      <OpeningDate>{dateLabel}</OpeningDate>
      <AbsoluteFill style={{ padding: "0 120px", justifyContent: "center" }}>
        {headline.map((line, i) => (
          <MaskedLine
            key={line}
            delay={CUTS.headline - 0.1 + i * 0.18}
            style={{
              fontSize: 172,
              fontWeight: 900,
              lineHeight: 1.22,
              letterSpacing: "-0.035em",
              color: i === headline.length - 1 ? RED : "#FFFFFF",
            }}
          >
            {line}
          </MaskedLine>
        ))}
        <div
          style={{
            width: 960 * rule,
            height: 4,
            margin: "40px 0 32px",
            backgroundColor: "rgba(184,200,230,0.35)",
          }}
        />
        <MaskedLine
          delay={CUTS.headline + 0.95}
          style={{ fontSize: 52, fontWeight: 600, lineHeight: 1.5 }}
        >
          {subheadline}
        </MaskedLine>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Strap: React.FC<{ text: string; sources: string[] }> = ({
  text,
  sources,
}) => (
  <div
    style={{
      position: "absolute",
      left: 120,
      right: 120,
      bottom: 72,
      height: 92,
      boxSizing: "border-box",
      padding: "0 36px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: PANEL,
      borderLeft: `10px solid ${RED}`,
    }}
  >
    <div style={{ fontSize: 40, fontWeight: 700 }}>{text}</div>
    <div style={{ fontSize: 30, fontWeight: 500, color: MUTED }}>
      출처 · {sources.join(" · ")}
    </div>
  </div>
);

const UpLine: React.FC<{ delay: number }> = ({ delay }) => {
  const p = useProgress(delay, 1.3, glide);
  const head = useProgress(delay + 1.1, 0.35);
  return (
    <svg width={390} height={130} viewBox="0 0 390 130" fill="none">
      <path
        d="M4 122 C 120 116, 200 96, 374 16"
        stroke={RED}
        strokeWidth={9}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="1 1.1"
        strokeDashoffset={1 - p}
        opacity={p > 0 ? 1 : 0}
      />
      <path
        d="M334 11 L376 15 L356 52"
        stroke={RED}
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={head}
      />
    </svg>
  );
};

/** 31일 중 집계된 날짜만큼 칸이 차례로 켜진다 */
const DayGrid: React.FC<{ days: number; delay: number }> = ({
  days,
  delay,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, width: 386 }}>
      {Array.from({ length: 31 }, (_, i) => {
        const on = interpolate(
          frame,
          [(delay + i * 0.045) * fps, (delay + i * 0.045 + 0.25) * fps],
          [0, 1],
          clamp,
        );
        return (
          <div
            key={i}
            style={{ width: 26, height: 26, backgroundColor: "#2A3D60" }}
          >
            {i < days ? (
              <div
                style={{ height: "100%", backgroundColor: RED, opacity: on }}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

const StatCard: React.FC<{ stat: Stat; index: number }> = ({ stat, index }) => {
  // 카드는 반 박자(0.25초) 간격으로 이어서 올라온다
  const delay = HALF_WIPE - 0.1 + index * 0.25;
  const p = useProgress(delay, 1);
  const main = index === 0;
  return (
    <div
      style={{
        flex: main ? 1.4 : 1,
        minWidth: 0,
        height: 540,
        boxSizing: "border-box",
        padding: "48px 48px 52px",
        borderRadius: 6,
        backgroundColor: main ? RED : PANEL,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        whiteSpace: "nowrap",
        opacity: interpolate(p, [0, 0.35], [0, 1], clamp),
        translate: `0 ${(1 - p) * 90}px`,
      }}
    >
      <div
        style={{
          fontSize: 42,
          fontWeight: 600,
          color: main ? "#FFFFFF" : MUTED,
        }}
      >
        {stat.label}
      </div>
      {stat.visual === "up" ? <UpLine delay={delay + 0.4} /> : null}
      {stat.visual === "days" ? (
        <DayGrid days={stat.value} delay={delay + 0.3} />
      ) : null}
      <div
        style={{
          // 세 자리부터는 단위까지 카드 안에 들어가도록 줄인다
          fontSize: main ? (stat.value > 99 ? 176 : 252) : 170,
          fontWeight: 900,
          lineHeight: 1,
          letterSpacing: "-0.03em",
        }}
      >
        {stat.prefix}
        <NumberCounter value={stat.value} delay={delay + 0.1} />
        <span
          style={{
            fontSize: 68,
            fontWeight: 700,
            marginLeft: 14,
            letterSpacing: 0,
          }}
        >
          {stat.unit}
        </span>
      </div>
    </div>
  );
};

const Stats: React.FC<{ stats: Stat[]; strap: string; sources: string[] }> = ({
  stats,
  strap,
  sources,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <Backdrop time={CUTS.stats - HALF_WIPE + frame / fps} />
      <div
        style={{
          position: "absolute",
          left: 120,
          right: 120,
          top: 236,
          display: "flex",
          gap: 32,
        }}
      >
        {stats.map((s, i) => (
          <StatCard key={s.label} stat={s} index={i} />
        ))}
      </div>
      <Strap text={strap} sources={sources} />
    </AbsoluteFill>
  );
};

const Compare: React.FC<{
  growthPercent: number;
  strap: string;
  sources: string[];
}> = ({ growthPercent, strap, sources }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const thisYear = Number((100 + growthPercent).toFixed(1));
  const unit = 1150 / Math.max(100, thisYear);
  const base = useProgress(HALF_WIPE + 0.1, 1.1);
  const same = useProgress(HALF_WIPE + 0.5, 1.1);
  // 두 막대가 나란해진 뒤 한 박자 쉬고, 늘어난 만큼만 더 자란다
  const extra = useProgress(HALF_WIPE + 2, 1.1);
  const row: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    height: 140,
    fontVariantNumeric: "tabular-nums",
  };
  const value: React.CSSProperties = {
    marginLeft: 32,
    fontSize: 104,
    fontWeight: 900,
  };
  const label: React.CSSProperties = {
    width: 250,
    fontSize: 54,
    fontWeight: 600,
  };
  const up = Math.max(0, thisYear - 100);
  const now = interpolate(extra, [0, 1], [100, thisYear]);
  return (
    <AbsoluteFill>
      <Backdrop time={CUTS.compare - HALF_WIPE + frame / fps} />
      <div style={{ position: "absolute", left: 120, top: 214 }}>
        <MaskedLine
          delay={HALF_WIPE - 0.15}
          style={{
            fontSize: 86,
            fontWeight: 900,
            lineHeight: 1.4,
            letterSpacing: "-0.02em",
          }}
        >
          전년을 100으로 보면, 올해는 {thisYear}
        </MaskedLine>
        <div style={{ ...row, marginTop: 70 }}>
          <div style={label}>전년</div>
          <div
            style={{
              width: 100 * unit * base,
              height: 132,
              backgroundColor: "#4A5F85",
            }}
          />
          <div style={{ ...value, opacity: base }}>100</div>
        </div>
        <div style={{ ...row, marginTop: 40 }}>
          <div style={label}>올해</div>
          <div
            style={{
              width: Math.min(100, thisYear) * unit * same,
              height: 132,
              backgroundColor: "#A8302B",
            }}
          />
          <div
            style={{
              width: up * unit * extra,
              height: 132,
              backgroundColor: RED,
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                fontSize: 62,
                fontWeight: 900,
                whiteSpace: "nowrap",
                opacity: interpolate(extra, [0.6, 0.95], [0, 1], clamp),
              }}
            >
              +{growthPercent}%
            </div>
          </div>
          <div style={{ ...value, opacity: same }}>
            {Number.isInteger(thisYear) ? Math.round(now) : now.toFixed(1)}
          </div>
        </div>
      </div>
      <Strap text={strap} sources={sources} />
    </AbsoluteFill>
  );
};

const End: React.FC<{ sources: string[]; dateLabel: string }> = ({
  sources,
  dateLabel,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = CUTS.end - HALF_WIPE + frame / fps;
  const rule = useProgress(HALF_WIPE, 0.8);
  return (
    <AbsoluteFill>
      <Backdrop time={time} />
      <Chip time={time} />
      <AbsoluteFill style={{ padding: "0 120px", justifyContent: "center" }}>
        <div
          style={{
            width: 160 * rule,
            height: 12,
            backgroundColor: RED,
            marginBottom: 40,
          }}
        />
        <MaskedLine
          delay={HALF_WIPE - 0.1}
          style={{
            fontSize: 56,
            fontWeight: 600,
            lineHeight: 1.4,
            color: MUTED,
          }}
        >
          출처
        </MaskedLine>
        {sources.map((s, i) => (
          <MaskedLine
            key={s}
            delay={HALF_WIPE + i * 0.16}
            style={{
              fontSize: 128,
              fontWeight: 900,
              lineHeight: 1.3,
              letterSpacing: "-0.03em",
            }}
          >
            {s}
          </MaskedLine>
        ))}
        <MaskedLine
          delay={HALF_WIPE + 0.45}
          style={{
            marginTop: 28,
            fontSize: 48,
            fontWeight: 500,
            lineHeight: 1.5,
            color: MUTED,
          }}
        >
          {dateLabel}
        </MaskedLine>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** 첫 0.2초와 마지막 0.5초를 네이비 화면으로 부드럽게 잇는다 */
const Curtain: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        backgroundColor: NAVY,
        opacity: interpolate(
          frame,
          [0, 0.2 * fps, durationInFrames - 0.5 * fps, durationInFrames - 1],
          [1, 0, 0, 1],
          clamp,
        ),
      }}
    />
  );
};

export const NewsBrief: React.FC<NewsBriefProps> = (props) => {
  const { fps } = useVideoConfig();
  const at = (sec: number) => Math.round(sec * fps);
  return (
    <AbsoluteFill
      style={{
        backgroundColor: NAVY,
        color: "#FFFFFF",
        fontFamily: "Noto Sans KR",
        wordBreak: "keep-all",
      }}
    >
      <Sequence
        name="1-2 오프닝 · 헤드라인"
        durationInFrames={at(CUTS.stats + HALF_WIPE)}
      >
        <Headline
          dateLabel={props.dateLabel}
          headline={props.headline}
          subheadline={props.subheadline}
        />
      </Sequence>
      <Sequence
        name="3 핵심 수치"
        from={at(CUTS.stats - HALF_WIPE)}
        durationInFrames={at(CUTS.compare - CUTS.stats + HALF_WIPE * 2)}
      >
        <BandWipe>
          <Stats
            stats={props.stats}
            strap={props.headline.join(" ")}
            sources={props.sources}
          />
        </BandWipe>
      </Sequence>
      <Sequence
        name="4 전년 비교"
        from={at(CUTS.compare - HALF_WIPE)}
        durationInFrames={at(CUTS.end - CUTS.compare + HALF_WIPE * 2)}
      >
        <BandWipe>
          <Compare
            growthPercent={props.growthPercent}
            strap={props.subheadline}
            sources={props.sources}
          />
        </BandWipe>
      </Sequence>
      <Sequence name="5 출처" from={at(CUTS.end - HALF_WIPE)}>
        <BandWipe>
          <End sources={props.sources} dateLabel={props.dateLabel} />
        </BandWipe>
      </Sequence>
      <TitlePlate title={props.title} />
      <Curtain />
      {props.note ? (
        <div
          style={{
            position: "absolute",
            left: 120,
            top: 62,
            padding: "8px 20px 10px",
            borderRadius: 8,
            backgroundColor: "rgba(255,255,255,.14)",
            fontSize: 32,
            fontWeight: 700,
          }}
        >
          {props.note}
        </div>
      ) : null}
      {props.sound ? <Audio src={staticFile("audio/news-theme.wav")} /> : null}
    </AbsoluteFill>
  );
};
