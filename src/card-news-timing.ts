/** 장당 3초, 전환 0.6초 (30fps 기준) */
export const CARD_FRAMES = 90;
export const FADE_FRAMES = 18;

/** 전환은 앞뒤 두 장이 겹치므로 그만큼 짧아진다. 6장이면 450프레임 = 15초 */
export const cardNewsDuration = (cards: number) =>
  cards * CARD_FRAMES - (cards - 1) * FADE_FRAMES;
