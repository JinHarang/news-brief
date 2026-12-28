import { Easing, interpolate } from "remotion";

export type Point = [number, number];

/** 장면 시각(초). 음악(scripts/make-map-audio.mjs)도 같은 시각을 쓴다 */
export const T = {
  zoom: 2.9,
  start: 3.3,
  walk: 5.5,
  stop: 9.4,
  leave: 10.3,
  arrive: 13.3,
  back: 14.6,
  total: 15.6,
} as const;

const W = 1920;
const H = 1080;
const LENS = 1800;

export const settle = Easing.bezier(0.16, 1, 0.3, 1);
export const glide = Easing.bezier(0.65, 0, 0.25, 1);
export const land = Easing.bezier(0.3, 1.5, 0.5, 1);

export const ramp = (
  t: number,
  from: number,
  seconds: number,
  easing = settle,
) =>
  interpolate(t, [from, from + seconds], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/** 경로를 길이 비율(0~1)로 찾을 수 있게 만든다 */
export const makePath = (points: Point[]) => {
  const at = [0];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    at.push(at[i - 1] + Math.hypot(bx - ax, by - ay));
  }
  const total = at[at.length - 1];
  const point = (p: number): Point => {
    const d = Math.min(1, Math.max(0, p)) * total;
    const i = Math.max(
      1,
      at.findIndex((v) => v >= d),
    );
    const k = (d - at[i - 1]) / (at[i] - at[i - 1] || 1);
    return [
      mix(points[i - 1][0], points[i][0], k),
      mix(points[i - 1][1], points[i][1], k),
    ];
  };
  return {
    point,
    /** 0부터 p까지 지나온 점들 */
    until: (p: number): Point[] => [
      ...points.filter((_, i) => at[i] < p * total),
      point(p),
    ],
    /** 카메라가 모퉁이마다 덜컥거리지 않도록 앞뒤를 평균 낸 위치 */
    smooth: (p: number): Point => {
      const n = 24;
      let x = 0;
      let y = 0;
      for (let i = 0; i <= n; i++) {
        const q = point(p + (i / n - 0.5) * 0.16);
        x += q[0] / (n + 1);
        y += q[1] / (n + 1);
      }
      return [x, y];
    },
    /** 경로에서 가장 가까운 곳의 길이 비율 */
    nearest: ([x, y]: Point) => {
      let best = 0;
      let min = Infinity;
      for (let i = 0; i <= 2000; i++) {
        const [a, b] = point(i / 2000);
        const d = Math.hypot(a - x, b - y);
        if (d < min) {
          min = d;
          best = i / 2000;
        }
      }
      return best;
    },
  };
};

export type Path = ReturnType<typeof makePath>;

/** 걸어온 비율. 중간 핀에서 잠시 멈췄다가 다시 출발한다 */
export const walked = (t: number, stop: number) =>
  t < T.leave
    ? stop * ramp(t, T.walk, T.stop - T.walk, Easing.bezier(0.45, 0, 0.45, 1))
    : mix(
        stop,
        1,
        ramp(t, T.leave, T.arrive - T.leave, Easing.bezier(0.45, 0, 0.45, 1)),
      );

/** 경로의 한 지점을 따라가는 카메라. 지도 원본 px 좌표를 쓴다 */
export const follow = (
  path: Path,
  progress: number,
  near: number,
  mapWidth: number,
  farZoom = 1,
) => {
  const fit = W / mapWidth;
  const zoom = mix(farZoom, 2, near);
  const tilt = (32 * near * Math.PI) / 180;
  const [px, py] = path.smooth(progress);
  // 지도 밖이 보이지 않도록 초점을 안쪽에 묶어 둔다
  const clamp = (v: number, a: number, b: number) =>
    Math.min(b, Math.max(a, v));
  const x = mix(W / 2, clamp(px * fit, 610, 1310), near);
  const y = mix(H / 2, clamp(py * fit - 40, 400, 800), near);
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const s = zoom * fit;
  return {
    near,
    /** 지도 px → 화면 px */
    project: ([mx, my]: Point): Point => {
      const dx = (mx - x / fit) * s;
      const dy = (my - y / fit) * s;
      const k = LENS / (LENS - dy * sin);
      return [W / 2 + dx * k, H / 2 + dy * cos * k];
    },
    /** 지도 이미지에 거는 같은 변환 */
    transform: `translate(${W / 2}px, ${H / 2}px) perspective(${LENS}px) rotateX(${tilt}rad) scale(${s}) translate(${-x / fit}px, ${-y / fit}px)`,
  };
};

/** 영상 시간에 맞춘 카메라 */
export const cameraAt = (
  t: number,
  path: Path,
  stop: number,
  mapWidth: number,
) =>
  follow(
    path,
    walked(t, stop),
    ramp(t, T.zoom, 2.3, glide) * (1 - ramp(t, T.back, 1.6, glide)),
    mapWidth,
    1.07 - 0.07 * ramp(t, 0, 3, Easing.linear),
  );
