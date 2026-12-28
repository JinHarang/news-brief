import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import { useMemo } from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  T,
  cameraAt,
  glide,
  land,
  makePath,
  ramp,
  walked,
  type Point,
} from "./map-camera";

loadFont({
  family: "Noto Sans KR",
  url: staticFile("fonts/NotoSansKR-VF.ttf"),
  weight: "100 900",
});

type Place = {
  name: string;
  /** 지도 원본 px 좌표 */
  x: number;
  y: number;
};

export type MapStoryProps = {
  map: string;
  mapSize: { width: number; height: number };
  start: Place;
  stop: Place;
  end: Place;
  route: Point[];
  totalKm: number;
  walkMinutes: number;
  credit: string;
  sound: boolean;
};

const INK = "#111C36";
const BLUE = "#2F5BFF";
const YELLOW = "#FFD23F";
const CORAL = "#F0512D";

const Pin: React.FC<{
  t: number;
  from: number;
  at: Point;
  color: string;
  kicker: string;
  name: string;
  /** 0이면 말풍선을 접는다 */
  open?: number;
  side?: "left" | "right";
}> = ({
  t,
  from,
  at: [x, y],
  color,
  kicker,
  name,
  open = 1,
  side = "right",
}) => {
  if (t < from) {
    return null;
  }
  const drop = ramp(t, from, 0.32, Easing.in(Easing.quad));
  const age = t - from - 0.32;
  // 바닥에 닿는 순간 살짝 눌렸다가 돌아온다
  const squash = age > 0 ? 0.2 * Math.exp(-age / 0.09) * Math.cos(age * 26) : 0;
  const bubble = ramp(t, from + 0.42, 0.4, land) * open;
  const ring = ramp(t, from + 0.32, 0.8);
  return (
    <div style={{ position: "absolute", left: x, top: y }}>
      <svg
        width={300}
        height={200}
        viewBox="-150 -100 300 200"
        style={{ position: "absolute", left: -150, top: -100 }}
      >
        <ellipse rx={24 * drop} ry={9 * drop} fill={INK} opacity={0.3} />
        {ring > 0 && ring < 1 ? (
          <ellipse
            rx={24 + ring * 110}
            ry={12 + ring * 55}
            fill="none"
            stroke={color}
            strokeWidth={7 * (1 - ring)}
          />
        ) : null}
      </svg>
      <svg
        width={92}
        height={118}
        viewBox="0 0 92 118"
        style={{
          position: "absolute",
          left: -46,
          top: -116,
          overflow: "visible",
          transformOrigin: "50% 100%",
          translate: `0 ${(1 - drop) * -520}px`,
          scale: `${1 + squash} ${1 - squash}`,
          filter: "drop-shadow(0 6px 8px rgba(17,28,54,.28))",
        }}
      >
        <path
          d="M46 114 C40 94 7 74 7 44 A39 39 0 0 1 85 44 C85 74 52 94 46 114 Z"
          fill={color}
          stroke="#FFFFFF"
          strokeWidth={6}
          strokeLinejoin="round"
        />
        <circle cx={46} cy={44} r={15} fill="#FFFFFF" />
      </svg>
      {bubble > 0.01 ? (
        <div
          style={{
            position: "absolute",
            top: -132,
            [side === "right" ? "left" : "right"]: 62,
            transformOrigin: side === "right" ? "0 70%" : "100% 70%",
            scale: bubble,
            backgroundColor: "#FFFFFF",
            borderRadius: 22,
            padding: "16px 32px 20px",
            color: INK,
            whiteSpace: "nowrap",
            boxShadow: "0 12px 32px rgba(17,28,54,.26)",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 62,
              [side === "right" ? "left" : "right"]: -11,
              width: 28,
              height: 28,
              rotate: "45deg",
              borderRadius: 5,
              backgroundColor: "#FFFFFF",
            }}
          />
          <div
            style={{
              position: "relative",
              fontSize: 30,
              fontWeight: 700,
              color: "#56617A",
              lineHeight: 1.35,
            }}
          >
            {kicker}
          </div>
          <div
            style={{
              position: "relative",
              fontSize: 54,
              fontWeight: 900,
              letterSpacing: "-0.03em",
              lineHeight: 1.25,
            }}
          >
            {name}
          </div>
        </div>
      ) : null}
    </div>
  );
};

/** 경로를 따라 걷는 사람 */
export const Walker: React.FC<{
  at: Point;
  stride: number;
  moving: number;
  scale: number;
}> = ({ at: [x, y], stride, moving, scale }) => {
  const swing = Math.sin(stride) * 34 * moving + 15 * (1 - moving);
  const bob = Math.abs(Math.cos(stride)) * 3 * moving;
  return (
    <svg
      width={120}
      height={120}
      viewBox="-60 -60 120 120"
      style={{
        position: "absolute",
        left: x - 60,
        top: y - 60,
        scale,
        overflow: "visible",
      }}
    >
      <ellipse cx={0} cy={8} rx={42} ry={40} fill={INK} opacity={0.22} />
      <circle r={39} fill={YELLOW} stroke="#FFFFFF" strokeWidth={7} />
      <g
        transform={`translate(0 ${-bob})`}
        stroke={INK}
        strokeWidth={7}
        strokeLinecap="round"
        fill="none"
      >
        <circle cx={-2} cy={-20} r={6.5} fill={INK} stroke="none" />
        <path d="M-1 -8 L1 6" />
        <path d="M1 6 V23" transform={`rotate(${swing} 1 6)`} />
        <path d="M1 6 V23" transform={`rotate(${-swing} 1 6)`} />
        <path
          d="M-1 -7 V6"
          strokeWidth={5}
          transform={`rotate(${-swing * 1.1} -1 -7)`}
        />
        <path
          d="M-1 -7 V6"
          strokeWidth={5}
          transform={`rotate(${swing * 1.1} -1 -7)`}
        />
      </g>
    </svg>
  );
};

const Title: React.FC<{ t: number; from: string; to: string }> = ({
  t,
  from,
  to,
}) => {
  const out = ramp(t, T.zoom - 0.1, 0.45, Easing.in(Easing.cubic));
  if (out >= 1) {
    return null;
  }
  // 첫 프레임부터 제목이 보이고, 화살표만 이어서 그려진다
  const arrow = ramp(t, 0.35, 0.9, glide);
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        top: 76,
        translate: `0 ${-out * 260}px`,
        padding: "30px 52px 36px",
        borderRadius: 32,
        backgroundColor: INK,
        color: "#FFFFFF",
        display: "flex",
        alignItems: "center",
        gap: 38,
        fontSize: 112,
        fontWeight: 900,
        letterSpacing: "-0.04em",
        lineHeight: 1.2,
        boxShadow: "0 18px 50px rgba(17,28,54,.35)",
      }}
    >
      {from}
      <svg width={150} height={70} viewBox="0 0 150 70">
        <g
          fill="none"
          stroke={YELLOW}
          strokeWidth={13}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M8 35 H140"
            pathLength={1}
            strokeDasharray="1 2"
            strokeDashoffset={1.02 * (1 - arrow)}
          />
          <path
            d="M112 9 L140 35 L112 61"
            pathLength={1}
            strokeDasharray="1 2"
            strokeDashoffset={1.02 * (1 - ramp(t, 1, 0.35))}
          />
        </g>
      </svg>
      {to}
    </div>
  );
};

/** 걷는 동안 거리를 세다가, 마지막에 넓어지며 합계가 된다 */
const Panel: React.FC<{
  t: number;
  km: number;
  totalKm: number;
  walkMinutes: number;
  from: string;
  to: string;
}> = ({ t, km, totalKm, walkMinutes, from, to }) => {
  if (t < T.walk - 0.3) {
    return null;
  }
  const show = ramp(t, T.walk - 0.3, 0.5);
  const grow = ramp(t, T.total - 0.35, 0.6, glide);
  const reveal = (delay: number) => ramp(t, T.total - 0.28 + delay, 0.6);
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        bottom: 76,
        width: 350 + 690 * grow,
        height: 150 + 122 * grow,
        translate: `0 ${(1 - show) * 260}px`,
        overflow: "hidden",
        borderRadius: 32,
        backgroundColor: INK,
        color: "#FFFFFF",
        boxShadow: "0 18px 50px rgba(17,28,54,.35)",
        whiteSpace: "nowrap",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 40,
          top: 24,
          opacity: 1 - ramp(t, T.total - 0.4, 0.2),
        }}
      >
        <div
          style={{
            fontSize: 28,
            fontWeight: 700,
            color: "#B9C4DE",
            lineHeight: 1.3,
          }}
        >
          걸어온 거리
        </div>
        <div
          style={{
            fontSize: 60,
            fontWeight: 900,
            letterSpacing: "-0.03em",
            lineHeight: 1.15,
          }}
        >
          {km.toFixed(1)}km
        </div>
      </div>
      {t > T.total - 0.3 ? (
        <div style={{ position: "absolute", left: 52, top: 36 }}>
          <div
            style={{
              fontSize: 40,
              fontWeight: 700,
              color: "#B9C4DE",
              lineHeight: 1.4,
              opacity: reveal(0),
            }}
          >
            {from} → {to}
          </div>
          <div
            style={{
              fontSize: 104,
              fontWeight: 900,
              letterSpacing: "-0.045em",
              lineHeight: 1.3,
              translate: `0 ${(1 - reveal(0.1)) * 130}px`,
            }}
          >
            총 <span style={{ color: YELLOW }}>{totalKm}km</span> · 도보{" "}
            <span style={{ color: YELLOW }}>{walkMinutes}분</span>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export const MapStory: React.FC<MapStoryProps> = (props) => {
  const { start, stop, end, route, mapSize, totalKm } = props;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const path = useMemo(() => makePath(route), [route]);
  const half = useMemo(
    () => path.nearest([stop.x, stop.y]),
    [path, stop.x, stop.y],
  );

  const p = walked(t, half);
  const camera = cameraAt(t, path, half, mapSize.width);
  const line = path
    .until(p)
    .map((q) =>
      camera
        .project(q)
        .map((v) => v.toFixed(2))
        .join(" "),
    )
    .join(" L ");
  const width = 13 + 7 * camera.near;
  // 걸음은 이동 거리에 맞춰지므로 멈추면 다리도 멈춘다
  const speed = (walked(t + 0.05, half) - walked(t - 0.05, half)) / 0.1;
  const moving = Math.min(1, speed * 14);
  const walker =
    ramp(t, T.walk - 0.5, 0.4, land) *
    (1 - ramp(t, T.arrive - 0.05, 0.25, glide));
  const stopOpen = 1 - ramp(t, T.leave + 1.1, 0.3, glide);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#F1EEE6",
        fontFamily: "Noto Sans KR",
        overflow: "hidden",
      }}
    >
      <Img
        src={staticFile(props.map)}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: mapSize.width,
          height: mapSize.height,
          maxWidth: "none",
          transformOrigin: "0 0",
          transform: camera.transform,
        }}
      />
      {/* 기울였을 때 먼 곳이 옅어지는 공기감 */}
      <AbsoluteFill
        style={{
          opacity: camera.near,
          background:
            "linear-gradient(#EAF3F8 0%, rgba(234,243,248,.55) 12%, rgba(234,243,248,0) 34%)",
        }}
      />
      {p > 0 ? (
        <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path
              d={`M ${line}`}
              stroke={INK}
              strokeOpacity={0.2}
              strokeWidth={width + 12}
              transform="translate(0 7)"
            />
            <path d={`M ${line}`} stroke="#FFFFFF" strokeWidth={width + 11} />
            <path d={`M ${line}`} stroke={BLUE} strokeWidth={width} />
          </g>
        </svg>
      ) : null}
      <Pin
        t={t}
        from={T.start}
        at={camera.project([start.x, start.y])}
        color={BLUE}
        kicker="출발"
        name={start.name}
      />
      <Pin
        t={t}
        from={T.stop - 0.35}
        at={camera.project([stop.x, stop.y])}
        color={INK}
        kicker={`중간 지점 · 약 ${(totalKm * half).toFixed(1)}km`}
        name={stop.name}
        open={stopOpen}
      />
      {walker > 0 ? (
        <Walker
          at={camera.project(path.point(p))}
          stride={p * 150}
          moving={moving}
          scale={walker}
        />
      ) : null}
      <Pin
        t={t}
        from={T.arrive - 0.1}
        at={camera.project([end.x, end.y])}
        color={CORAL}
        kicker="도착"
        name={end.name}
      />
      <Title t={t} from={start.name} to={end.name} />
      <Panel
        t={t}
        km={totalKm * p}
        totalKm={totalKm}
        walkMinutes={props.walkMinutes}
        from={start.name}
        to={end.name}
      />
      <div
        style={{
          position: "absolute",
          right: 28,
          bottom: 24,
          padding: "5px 14px 7px",
          borderRadius: 10,
          backgroundColor: "rgba(255,255,255,.88)",
          color: "#39435A",
          fontSize: 24,
          fontWeight: 600,
        }}
      >
        {props.credit}
      </div>
      {props.sound ? <Audio src={staticFile("audio/map-theme.wav")} /> : null}
    </AbsoluteFill>
  );
};
