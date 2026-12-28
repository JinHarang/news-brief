/** 장면이 시작되는 시각(초). 음악(scripts/make-smishing-audio.mjs)도 같은 시각을 쓴다 */
export const S = {
  reveal: 3,
  tap: 7.5,
  dialog: 7.9,
  trap: 9.5,
  spread: 14.5,
  news: 20.5,
  chart: 26.5,
  types: 32,
  words: 37,
  steps: 43.5,
  stepLength: 3.125,
  end: 56,
  total: 60,
} as const;
