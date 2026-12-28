import { Easing, interpolate } from "remotion";

/** 장면이 바뀌는 시각(초). 음악(scripts/make-promo-audio.mjs)도 같은 시각을 쓴다 */
export const T = {
  open: 2.7,
  points: [3.25, 4.9, 6.4],
  drip: 4.95,
  splash: 5.35,
  leaves: 6.4,
  discount: 8,
  price: 9.5,
  cta: 12,
  close: 12.5,
} as const;

export const settle = Easing.bezier(0.16, 1, 0.3, 1);
export const glide = Easing.bezier(0.65, 0, 0.25, 1);
export const land = Easing.bezier(0.3, 1.5, 0.5, 1);

/** from초부터 seconds초 동안 0→1 */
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

/** 카메라처럼 부드럽게 이어지는 값 */
export const keys = (t: number, at: number[], values: number[]) =>
  interpolate(t, at, values, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: glide,
  });
