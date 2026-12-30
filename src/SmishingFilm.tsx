import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import { useEffect, useState } from "react";
import { Backdrop, BandWipe } from "./NewsBrief";
import { NumberCounter } from "./number-counter.element";
import { glide, keys, land, ramp } from "./promo-motion";
import { FACTS } from "./smishing-facts";
import { SMISHING_CAPTIONS, type SmishingCaption } from "./smishing-captions";
import { SOHEE_CAPTIONS } from "./smishing-captions-sohee";
import { S } from "./smishing-timing";
import { SmishingCaptions } from "./SmishingCaptions";
import {
  AdScreen,
  INK,
  InfectedScreen,
  MessageScreen,
  PAPER,
  Phone,
  RED,
  StepScreen,
  YELLOW,
} from "./SmishPhone";

const font = loadFont({
  family: "Noto Sans KR",
  url: staticFile("fonts/NotoSansKR-VF.ttf"),
  weight: "100 900",
});

export type SmishingFilmProps = {
  sound: boolean;
  captions: boolean;
  narration: boolean;
  /** 목소리마다 대본과 자막 시각이 다르다 */
  voice: "sohee" | "sunhi";
};

const VOICES = {
  sohee: { lines: SOHEE_CAPTIONS, file: "audio/smishing-voice-sohee.wav" },
  sunhi: { lines: SMISHING_CAPTIONS, file: "audio/smishing-voice.wav" },
};

const LEFT = 130;
const exit = (t: number, at: number) =>
  ramp(t, at - 0.3, 0.3, Easing.in(Easing.cubic));

/** 내레이션이 나오는 동안 음악을 낮춘다. 문장 사이 짧은 틈에는 그대로 둔다 */
const musicVolume = (t: number, lines: SmishingCaption[]) => {
  const talk = Math.max(
    ...lines.map(({ startMs, endMs }) =>
      Math.min(
        ramp(t, startMs / 1000 - 0.2, 0.25, Easing.linear),
        1 - ramp(t, endMs / 1000, 0.45, Easing.linear),
      ),
    ),
  );
  return 1 - 0.8 * talk;
};

const useTime = () => useCurrentFrame() / useVideoConfig().fps;

/** 보이지 않는 선 아래에서 올라오는 글줄 */
const Rise: React.FC<{
  t: number;
  from: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ t, from, style, children }) => (
  <div
    style={{
      overflow: "hidden",
      whiteSpace: "nowrap",
      padding: "0.05em 0",
      ...style,
    }}
  >
    <div style={{ translate: `0 ${(1 - ramp(t, from, 0.6)) * 118}%` }}>
      {children}
    </div>
  </div>
);

const Copy: React.FC<{
  t: number;
  from: number;
  to: number;
  title: string[];
  sub?: string[];
  color: string;
  size?: number;
  top?: number;
}> = ({ t, from, to, title, sub = [], color, size = 132, top = 540 }) => {
  const out = exit(t, to);
  if (t < from || out >= 1) {
    return null;
  }
  return (
    <div
      style={{
        position: "absolute",
        left: LEFT,
        top,
        translate: `${-out * 90}px -50%`,
        opacity: 1 - out,
        color,
      }}
    >
      {title.map((line, i) => (
        <Rise
          key={line}
          t={t}
          from={from + i * 0.12}
          style={{
            fontSize: size,
            fontWeight: 900,
            lineHeight: 1.2,
            letterSpacing: "-0.045em",
            marginLeft: -6,
          }}
        >
          {line}
        </Rise>
      ))}
      <div style={{ marginTop: sub.length ? 30 : 0 }}>
        {sub.map((line, i) => (
          <Rise
            key={line}
            t={t}
            from={from + 0.45 + i * 0.1}
            style={{
              fontSize: 54,
              fontWeight: 700,
              lineHeight: 1.36,
              letterSpacing: "-0.03em",
            }}
          >
            {line}
          </Rise>
        ))}
      </div>
    </div>
  );
};

const Foot: React.FC<{ color: string; children: React.ReactNode }> = ({
  color,
  children,
}) => (
  <div
    style={{
      position: "absolute",
      left: LEFT,
      bottom: 56,
      fontSize: 32,
      fontWeight: 600,
      color,
    }}
  >
    {children}
  </div>
);

/** 악성 앱이 주소록의 지인에게 같은 문자를 보내는 모습 */
const PEOPLE = [
  { name: "엄마", x: 430, y: 250, at: 0 },
  { name: "친구", x: 1480, y: 220, at: 0.35 },
  { name: "동생", x: 330, y: 640, at: 0.7 },
  { name: "직장 동료", x: 1580, y: 600, at: 1.05 },
];
const Spread: React.FC<{ t: number }> = ({ t }) => {
  const show = ramp(t, S.spread, 1, glide);
  if (show === 0 || t > S.news + 1) {
    return null;
  }
  const go = S.spread + 1.6;
  const zoom = 1.28 - 0.2 * ramp(t, S.spread, 7.5, Easing.out(Easing.quad));
  return (
    <AbsoluteFill style={{ opacity: show }}>
      <Img
        src={staticFile("map.png")}
        style={{
          width: 1920,
          height: 1080,
          scale: String(zoom),
          filter: "grayscale(1) brightness(.42) contrast(1.05)",
        }}
      />
      <AbsoluteFill style={{ backgroundColor: "rgba(20,38,72,.5)" }} />
      <svg
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
      >
        {PEOPLE.map((p) => {
          const k = ramp(t, go + p.at, 0.8, glide);
          const mx = (960 + p.x) / 2;
          const my = Math.min(p.y, 440) - 90;
          const q = 1 - k;
          const x = q * q * 960 + 2 * q * k * mx + k * k * p.x;
          const y = q * q * 440 + 2 * q * k * my + k * k * p.y;
          return k > 0 ? (
            <g key={p.name}>
              <path
                d={`M960 440 Q${mx} ${my} ${p.x} ${p.y}`}
                fill="none"
                stroke={RED}
                strokeWidth={9}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1 2"
                strokeDashoffset={1.02 * (1 - k)}
              />
              {k < 1 ? (
                <g transform={`translate(${x} ${y})`}>
                  <rect
                    x={-40}
                    y={-28}
                    width={80}
                    height={56}
                    rx={10}
                    fill={PAPER}
                  />
                  <path
                    d="M-34 -20 L0 6 L34 -20"
                    fill="none"
                    stroke={RED}
                    strokeWidth={7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              ) : null}
            </g>
          ) : null;
        })}
      </svg>
      {PEOPLE.map((p) => {
        const pop = ramp(t, go + p.at + 0.65, 0.4, land);
        return (
          <div
            key={p.name}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              translate: "-50% -50%",
              scale: String(pop),
              padding: "18px 34px 24px",
              borderRadius: 26,
              backgroundColor: PAPER,
              color: INK,
              textAlign: "center",
              whiteSpace: "nowrap",
            }}
          >
            <div style={{ fontSize: 48, fontWeight: 900 }}>{p.name}</div>
            <div style={{ fontSize: 34, fontWeight: 700, color: "#B3261E" }}>
              할인 쿠폰 도착!
            </div>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 214,
          textAlign: "center",
          color: PAPER,
          fontSize: 80,
          fontWeight: 900,
          letterSpacing: "-0.04em",
          lineHeight: 1.28,
        }}
      >
        <Rise t={t} from={S.spread + 0.6}>
          내 주소록으로 퍼질 수 있어요
        </Rise>
      </div>
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          bottom: 40,
          display: "flex",
          justifyContent: "space-between",
          color: "#C6D3E8",
          fontSize: 30,
          fontWeight: 600,
        }}
      >
        <span>출처: {FACTS.appSource} · 위치와 인물은 예시</span>
        <span>지도 데이터 © OpenStreetMap contributors</span>
      </div>
    </AbsoluteFill>
  );
};

const News: React.FC = () => {
  const t = useTime();
  return (
    <BandWipe>
      <Backdrop time={t} />
      <div style={{ position: "absolute", left: LEFT, top: 150, color: PAPER }}>
        <Rise
          t={t}
          from={0.6}
          style={{
            fontSize: 92,
            fontWeight: 900,
            letterSpacing: "-0.04em",
            lineHeight: 1.25,
          }}
        >
          2024년에 신고되거나 차단된 스미싱 문자
        </Rise>
        <div
          style={{
            marginTop: 60,
            marginLeft: -14,
            fontSize: 330,
            fontWeight: 900,
            lineHeight: 1.1,
            letterSpacing: "-0.05em",
            color: YELLOW,
            whiteSpace: "nowrap",
          }}
        >
          <NumberCounter value={2196469} delay={0.7} seconds={1.6} />
          <span style={{ fontSize: 150, color: PAPER, marginLeft: 24 }}>
            건
          </span>
        </div>
        <Rise
          t={t}
          from={2.3}
          style={{ marginTop: 50, fontSize: 60, fontWeight: 700 }}
        >
          문자를 센 숫자이고, 피해 건수는 아니에요
        </Rise>
      </div>
      <Foot color="#B8C8E6">출처: {FACTS.yearlySource}</Foot>
    </BandWipe>
  );
};

/** 0에서 시작하는 하나의 축만 쓴다 */
const Chart: React.FC = () => {
  const t = useTime();
  const swap = S.types - S.chart;
  const out = exit(t, swap);
  const max = 2196469;
  const H = 560;
  const p2 = Math.max(0, t - swap);
  return (
    <AbsoluteFill>
      <Backdrop time={t + 6} />
      {out < 1 ? (
        <AbsoluteFill style={{ opacity: 1 - out, color: PAPER }}>
          <div style={{ position: "absolute", left: LEFT, top: 110 }}>
            <Rise
              t={t}
              from={0}
              style={{
                fontSize: 112,
                fontWeight: 900,
                letterSpacing: "-0.045em",
                lineHeight: 1.22,
              }}
            >
              2년 사이
            </Rise>
            <Rise
              t={t}
              from={2.5}
              style={{
                fontSize: 190,
                fontWeight: 900,
                letterSpacing: "-0.05em",
                lineHeight: 1.15,
                color: YELLOW,
                marginLeft: -8,
              }}
            >
              약 59배
            </Rise>
            <Rise
              t={t}
              from={2.9}
              style={{ marginTop: 22, fontSize: 46, fontWeight: 700 }}
            >
              신고·차단된 문자 기준
            </Rise>
          </div>
          <div
            style={{
              position: "absolute",
              left: 860,
              right: 120,
              top: 210,
              height: H,
              borderBottom: "5px solid #8FA5CB",
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            {FACTS.yearly.map((b, i) => {
              const k = ramp(t, 0.3 + i * 0.7, i === 2 ? 1.3 : 0.7);
              return (
                <div
                  key={b.label}
                  style={{ position: "relative", width: 260, height: H }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: 30,
                      right: 30,
                      bottom: 0,
                      height: (b.value / max) * H * k,
                      borderRadius: "10px 10px 0 0",
                      backgroundColor: i === 2 ? YELLOW : "#5B86F7",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      left: -40,
                      right: -40,
                      bottom: (b.value / max) * H * k + 12,
                      textAlign: "center",
                      fontSize: 56,
                      fontWeight: 900,
                      fontVariantNumeric: "tabular-nums",
                      opacity: ramp(t, 0.3 + i * 0.7, 0.3),
                    }}
                  >
                    {Math.round(b.value * k).toLocaleString("ko-KR")}
                  </div>
                  <div
                    style={{
                      position: "absolute",
                      top: H + 20,
                      left: 0,
                      right: 0,
                      textAlign: "center",
                      fontSize: 46,
                      fontWeight: 700,
                    }}
                  >
                    {b.label}
                  </div>
                </div>
              );
            })}
          </div>
          <Foot color="#B8C8E6">출처: {FACTS.yearlySource} · 단위: 건</Foot>
        </AbsoluteFill>
      ) : null}
      {t >= swap ? (
        <AbsoluteFill style={{ color: PAPER }}>
          <div style={{ position: "absolute", left: LEFT, top: 100 }}>
            <Rise
              t={p2}
              from={0}
              style={{
                fontSize: 104,
                fontWeight: 900,
                letterSpacing: "-0.045em",
              }}
            >
              누구인 척 문자를 보낼까요?
            </Rise>
          </div>
          {FACTS.types.map((b, i) => {
            const k = ramp(p2, 0.35 + i * 0.4, 0.8);
            return (
              <div
                key={b.label}
                style={{
                  position: "absolute",
                  left: LEFT,
                  right: 120,
                  top: 285 + i * 192,
                }}
              >
                <div
                  style={{
                    opacity: ramp(p2, 0.3 + i * 0.4, 0.3),
                    fontSize: 54,
                    fontWeight: 900,
                  }}
                >
                  {b.label}
                  <span
                    style={{
                      marginLeft: 26,
                      fontSize: 42,
                      fontWeight: 600,
                      color: "#C6D3E8",
                    }}
                  >
                    {b.sub}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 28,
                    marginTop: 14,
                  }}
                >
                  <div
                    style={{
                      width: b.value * 24 * k,
                      height: 78,
                      borderRadius: "0 10px 10px 0",
                      backgroundColor: i === 0 ? YELLOW : "#5B86F7",
                    }}
                  />
                  <span
                    style={{
                      fontSize: 72,
                      fontWeight: 900,
                      fontVariantNumeric: "tabular-nums",
                      opacity: ramp(p2, 0.35 + i * 0.4, 0.3),
                    }}
                  >
                    {(b.value * k).toFixed(1)}%
                  </span>
                </div>
              </div>
            );
          })}
          <Foot color="#B8C8E6">
            출처: {FACTS.typesSource} · 2023~2025년 누적, 주요 유형 세 가지
          </Foot>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

/** 릴스 자막처럼 한 마디씩, 노란 박스가 행동을 짚는다 */
const LINES = [
  { a: "문자 속 링크는", b: "누르지 말고", at: 0 },
  { a: "문자로 온 앱은", b: "설치하지 말고", at: 2 },
  { a: "공식 앱·홈페이지에서", b: "직접 확인하세요", at: 4 },
];
const Words: React.FC = () => {
  const t = useTime();
  const length = S.steps - S.words;
  const cover = ramp(t, 0, 0.5, glide);
  return (
    <AbsoluteFill
      style={{ clipPath: `circle(${cover * 1150}px at 960px 540px)` }}
    >
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(1300px 900px at 50% 45%, #4A2F9E, #1B1546 80%)",
        }}
      />
      {LINES.map((l, i) => {
        const end = LINES[i + 1]?.at ?? length + 1;
        const from = l.at + (i ? 0 : 0.25);
        const out =
          i === 2 ? 0 : ramp(t, end - 0.18, 0.2, Easing.in(Easing.quad));
        if (t < from || out >= 1) {
          return null;
        }
        const box = ramp(t, from + 0.35, 0.4, glide);
        return (
          <div
            key={l.b}
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 26,
              fontWeight: 900,
              letterSpacing: "-0.045em",
              color: PAPER,
              opacity: 1 - out,
              translate: `0 ${-out * 120}px`,
            }}
          >
            <Rise t={t} from={from} style={{ fontSize: 116, lineHeight: 1.3 }}>
              {l.a}
            </Rise>
            <div
              style={{
                position: "relative",
                fontSize: 226,
                lineHeight: 1.24,
                padding: "8px 60px 26px",
                whiteSpace: "nowrap",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  width: `${box * 100}%`,
                  borderRadius: 34,
                  backgroundColor: YELLOW,
                }}
              />
              <span
                style={{
                  position: "relative",
                  color: INK,
                  opacity: ramp(t, from + 0.4, 0.2),
                }}
              >
                {l.b}
              </span>
            </div>
          </div>
        );
      })}
      <Foot color="#CFC6F2">
        출처: 금융위 2026.10.8, 개인정보보호위 2026.9.11
      </Foot>
    </AbsoluteFill>
  );
};

const STEPS = [
  { title: ["비행기 모드를", "켜세요"], sub: ["전원을 꺼도 돼요"] },
  {
    title: ["다른 전화로", "112에 신고"],
    sub: ["돈이 나갔다면 지급정지부터 요청", "1394로 신고해도 돼요"],
  },
  {
    title: ["악성 앱을", "지우세요"],
    sub: ["백신 앱으로 검사하거나", "휴대폰을 초기화"],
  },
  {
    title: ["빠져나간 게", "없는지 확인"],
    sub: ["소액결제는 통신사 앱에서", "명의도용은 엠세이퍼에서"],
  },
];

const Steps: React.FC<{ t: number }> = ({ t }) => {
  const i = Math.min(3, Math.floor((t - S.steps) / S.stepLength));
  const step = STEPS[i];
  const from = S.steps + i * S.stepLength;
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: LEFT,
          top: 92,
          color: INK,
          fontSize: 50,
          fontWeight: 800,
        }}
      >
        이미 앱을 설치했다면
        <div style={{ display: "flex", gap: 14, marginTop: 22 }}>
          {STEPS.map((_, k) => (
            <div
              key={k}
              style={{
                width: 190,
                height: 14,
                backgroundColor: "rgba(14,26,43,.2)",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${100 * ramp(t, S.steps + k * S.stepLength, S.stepLength, Easing.linear)}%`,
                  backgroundColor: INK,
                }}
              />
            </div>
          ))}
        </div>
      </div>
      <Copy
        key={i}
        t={t}
        from={from + (i ? 0.02 : 0.25)}
        to={from + S.stepLength}
        title={step.title}
        sub={step.sub}
        color={INK}
        size={150}
        top={550}
      />
      <Foot color="#4A3F0A">{FACTS.stepsSource}</Foot>
    </>
  );
};

const PhoneLayer: React.FC<{ t: number }> = ({ t }) => {
  const hidden = t > S.news + 0.9 && t < S.steps;
  if (hidden) {
    return null;
  }
  const late = t >= S.steps;
  const drift = Math.sin(t * 0.9) * 6;
  const at = late
    ? {
        x: 1430,
        y: 540 + (1 - ramp(t, S.steps, 0.8)) * 1100,
        s: 0.93,
        yaw: -11,
        roll: 2,
      }
    : {
        x: keys(
          t,
          [0, S.reveal, 4.2, S.spread, 15.6],
          [960, 960, 1400, 1400, 960],
        ),
        // 문자가 오면 말풍선이 읽히도록 다가갔다가 물러난다
        y: keys(
          t,
          [0, S.reveal, 5, 6.1, 6.9, S.spread, 15.6],
          [730, 690, 730, 730, 540, 540, 440],
        ),
        s: keys(
          t,
          [0, S.reveal, 5, 6.1, 6.9, S.trap, 10.1, S.spread, 15.6],
          [1.56, 1.46, 1.36, 1.36, 0.93, 0.93, 0.99, 0.99, 0.42],
        ),
        yaw: keys(t, [S.reveal, 4.2, S.spread, 15.6], [0, -12, -12, 0]),
        roll: keys(t, [S.reveal, 4.2, S.spread, 15.6], [0, 2, 2, 0]),
      };
  // 함정이 드러나는 순간 짧게 떨린다
  const age = t - S.trap;
  const shake =
    age > 0 && age < 0.5 ? Math.sin(age * 70) * 16 * (1 - age / 0.5) : 0;
  const i = Math.min(3, Math.floor((t - S.steps) / S.stepLength));
  const message = t > S.reveal + 0.9 && t < S.tap - 0.7;
  return (
    <Phone
      x={at.x + shake}
      y={at.y + (t > 4.5 ? drift : 0)}
      scale={at.s}
      yaw={at.yaw}
      roll={at.roll}
    >
      {t >= S.end ? (
        <MessageScreen
          t={t}
          from={S.end - 1}
          deleted={ramp(t, S.end + 0.9, 0.7, glide)}
        />
      ) : late ? (
        <StepScreen index={i} t={t - S.steps - i * S.stepLength} />
      ) : (
        <>
          {t > S.spread + 0.6 ? <InfectedScreen /> : <AdScreen t={t} />}
          {message ? (
            <div
              style={{
                position: "absolute",
                inset: 0,
                translate: `${
                  -100 * (1 - ramp(t, S.reveal + 0.9, 0.45, glide)) +
                  -100 * ramp(t, S.tap - 1.15, 0.45, glide)
                }% 0`,
              }}
            >
              <MessageScreen
                t={t}
                from={S.reveal + 1.2}
                mark={ramp(t, S.reveal + 2, 0.55, glide)}
              />
            </div>
          ) : null}
        </>
      )}
    </Phone>
  );
};

/** 화면을 누르는 손끝 */
const Tap: React.FC<{ t: number }> = ({ t }) => {
  const p = ramp(t, S.tap - 0.6, 0.6);
  const gone = ramp(t, S.tap + 0.25, 0.3);
  const ring = ramp(t, S.tap, 0.6);
  return p > 0 && gone < 1 ? (
    <svg
      width={320}
      height={320}
      viewBox="-160 -160 320 320"
      style={{
        position: "absolute",
        left: 1400 - 160 + (1 - p) * 300,
        top: 920 - 160 + (1 - p) * 220,
        opacity: 1 - gone,
      }}
    >
      <circle r={44} fill="rgba(14,26,43,.5)" stroke={PAPER} strokeWidth={8} />
      <circle
        r={44 + ring * 100}
        fill="none"
        stroke={PAPER}
        strokeWidth={10 * (1 - ring)}
      />
    </svg>
  ) : null;
};

export const SmishingFilm: React.FC<SmishingFilmProps> = ({
  sound,
  captions,
  narration,
  voice,
}) => {
  const t = useTime();
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("글꼴"));
  useEffect(() => {
    font.then(() => continueRender(handle)).catch(cancelRender);
  }, [handle, continueRender, cancelRender]);
  const { fps } = useVideoConfig();
  const { lines, file } = VOICES[voice];
  const trap = ramp(t, S.trap, 0.7, glide);
  return (
    <AbsoluteFill
      style={{
        fontFamily: "Noto Sans KR",
        backgroundColor: t >= S.steps ? YELLOW : "#9FDADF",
        overflow: "hidden",
        wordBreak: "keep-all",
      }}
    >
      {trap > 0 && t < S.spread + 1 ? (
        <AbsoluteFill
          style={{
            backgroundColor: "#8E1B1B",
            clipPath: `circle(${trap * 2000}px at 1400px 560px)`,
          }}
        />
      ) : null}
      <Spread t={t} />
      {t < S.trap ? (
        <>
          <Copy
            t={t}
            from={S.reveal + 0.9}
            to={S.tap - 0.4}
            title={["이 광고는", "문자 속 링크로", "열렸어요"]}
            color={INK}
          />
          <Copy
            t={t}
            from={S.dialog}
            to={S.trap}
            title={["주문하려니", "앱을 설치하래요"]}
            color={INK}
          />
        </>
      ) : null}
      <Copy
        t={t}
        from={S.trap + 0.25}
        to={S.trap + 2.3}
        title={["할인은", "미끼였어요"]}
        color={PAPER}
        size={190}
      />
      <Copy
        t={t}
        from={S.trap + 2.3}
        to={S.spread}
        title={["앱까지 설치하면", "위험해져요"]}
        sub={["링크만 눌렀다고", "악성 앱에 감염되지는 않아요"]}
        color={PAPER}
      />
      {t >= S.steps && t < S.end ? <Steps t={t} /> : null}
      {t >= S.end ? (
        <AbsoluteFill style={{ backgroundColor: "#9FDADF" }}>
          <Copy
            t={t}
            from={S.end + 0.1}
            to={S.total + 5}
            title={["모르는 링크는", "누르지 말고 삭제"]}
            sub={[
              "헷갈리면 카카오톡 ‘보호나라’ 채널에서 확인",
              "스미싱 상담은 118 (무료)",
            ]}
            color={INK}
            size={136}
          />
        </AbsoluteFill>
      ) : null}
      <PhoneLayer t={t} />
      <Tap t={t} />
      {t > 4.2 && t < S.trap ? (
        <Foot color="#1D4A52">문자와 제품은 이해를 돕기 위한 예시</Foot>
      ) : null}
      {t > S.trap + 2.3 && t < S.spread ? (
        <Foot color="#FFD9D6">출처: {FACTS.appSource}</Foot>
      ) : null}
      {t > S.end ? (
        <Foot color="#1D4A52">출처: {FACTS.helpSource}, 금융위원회</Foot>
      ) : null}
      <Sequence
        name="숫자로 보기"
        from={S.news * 30}
        durationInFrames={(S.chart - S.news) * 30}
      >
        <News />
      </Sequence>
      <Sequence
        name="차트"
        from={S.chart * 30}
        durationInFrames={(S.words - S.chart + 0.5) * 30}
      >
        <Chart />
      </Sequence>
      <Sequence
        name="기억할 말"
        from={S.words * 30}
        durationInFrames={(S.steps - S.words) * 30}
      >
        <Words />
      </Sequence>
      {captions ? <SmishingCaptions lines={lines} /> : null}
      {sound ? (
        <Audio
          name="음악"
          src={staticFile("audio/smishing-theme.wav")}
          volume={(f) => (narration ? musicVolume(f / fps, lines) : 1)}
        />
      ) : null}
      {sound && narration ? (
        <Audio name="내레이션" src={staticFile(file)} />
      ) : null}
    </AbsoluteFill>
  );
};
