import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import { useMemo } from "react";
import {
  AbsoluteFill,
  Easing,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import stations from "./map-stations.json";
import {
  T,
  glide,
  land,
  makePath,
  ramp,
  walked,
  type Point,
} from "./map-camera";
import {
  MapScene,
  PIN_HEAD,
  PIN_LEAN,
  SKY,
  cameraAt,
  pinScale,
  toWorld,
  type MapCamera,
} from "./MapScene";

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

/**
 * 옆으로 돌아 들어오는 카드. offset 0이 정면이다.
 * Swiper의 coverflow 효과(MIT, © 2019 Vladimir Kharlampidi) 계산식을 옮겼다.
 */
const coverflow = (offset: number, rotate = 70, depth = 260) =>
  `perspective(1200px) translate3d(0, 0, ${-depth * Math.abs(offset)}px) rotateY(${rotate * offset}deg)`;

/** 3D 핀 머리 옆에 뜨는 말풍선 */
const Bubble: React.FC<{
  t: number;
  from: number;
  at: Point;
  kicker: string;
  color: string;
  name: string;
  /** 0이면 말풍선을 접는다 */
  open?: number;
  side?: "left" | "right";
}> = ({
  t,
  from,
  at: [x, y],
  kicker,
  color,
  name,
  open = 1,
  side = "right",
}) => {
  const bubble = ramp(t, from + 0.42, 0.5, land) * open;
  if (bubble < 0.01) {
    return null;
  }
  return (
    <div style={{ position: "absolute", left: x, top: y }}>
      <div
        style={{
          position: "absolute",
          top: -66,
          [side === "right" ? "left" : "right"]: 62,
          transformOrigin: side === "right" ? "0 70%" : "100% 70%",
          opacity: Math.min(1, bubble * 1.6),
          transform: coverflow((side === "right" ? -1 : 1) * (1 - bubble)),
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
            color,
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
    </div>
  );
};

/** 건물에 가리지 않게 지도 위에 띄운 역 이름. 가까이 내려갔을 때만 보인다 */
const Stations: React.FC<{
  view: MapCamera;
  size: { width: number; height: number };
}> = ({ view, size }) => {
  if (view.near < 0.5) {
    return null;
  }
  const eye = view.camera.position;
  return (stations as [string, number, number][]).map(([name, x, y]) => {
    const at = toWorld([x, y], size, 0.3);
    const far = Math.hypot(at[0] - eye.x, at[1] - eye.y, at[2] - eye.z);
    const [left, top] = view.project(at);
    // 먼 역은 안개처럼 옅어진다
    const opacity = (view.near - 0.5) * 2 * Math.min(1, (20 - far) / 5);
    if (opacity <= 0 || left < -100 || left > 2020 || top < -50 || top > 1130) {
      return null;
    }
    return (
      <div
        key={name}
        style={{
          position: "absolute",
          left,
          top,
          translate: "-50% -50%",
          scale: String(Math.min(1.15, 11.5 / far)),
          opacity,
          padding: "4px 16px 6px",
          borderRadius: 99,
          backgroundColor: "rgba(255,255,255,.92)",
          color: "#39435A",
          fontSize: 28,
          fontWeight: 700,
          whiteSpace: "nowrap",
          boxShadow: "0 4px 12px rgba(17,28,54,.18)",
        }}
      >
        {name}
      </div>
    );
  });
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
  const view = cameraAt(t, path, half, mapSize);
  const spot = (place: Place) => toWorld([place.x, place.y], mapSize);
  const pins = [
    { from: T.start, at: spot(start), color: BLUE, size: 1 },
    { from: T.stop - 0.35, at: spot(stop), color: BLUE, size: 0.8 },
    { from: T.arrive - 0.1, at: spot(end), color: CORAL, size: 1 },
  ];
  const head = (i: number) => {
    const [x, , z] = pins[i].at;
    const h = PIN_HEAD * pinScale(view.distance) * pins[i].size;
    return view.project([
      x,
      h * Math.cos(PIN_LEAN),
      z - h * Math.sin(PIN_LEAN),
    ]);
  };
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
        backgroundColor: SKY,
        fontFamily: "Noto Sans KR",
        overflow: "hidden",
      }}
    >
      <MapScene
        t={t}
        map={props.map}
        size={mapSize}
        path={path}
        p={p}
        view={view}
        start={pins[0].at}
        pins={pins}
      />
      <Stations view={view} size={mapSize} />
      <Bubble
        t={t}
        from={T.start}
        at={head(0)}
        kicker="출발"
        color={BLUE}
        name={start.name}
      />
      <Bubble
        t={t}
        from={T.stop - 0.35}
        at={head(1)}
        kicker={`중간 지점 · 약 ${(totalKm * half).toFixed(1)}km`}
        color={BLUE}
        name={stop.name}
        open={stopOpen}
      />
      {walker > 0 ? (
        <Walker
          at={view.project(toWorld(path.point(p), mapSize, 0.05))}
          stride={p * 150}
          moving={moving}
          scale={walker}
        />
      ) : null}
      <Bubble
        t={t}
        from={T.arrive - 0.1}
        at={head(2)}
        kicker="도착"
        color={CORAL}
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
        {props.credit} · 건물 높이 GIS건물통합정보(1.5배 강조, 일부 추정)
      </div>
      {props.sound ? <Audio src={staticFile("audio/map-theme.wav")} /> : null}
    </AbsoluteFill>
  );
};
