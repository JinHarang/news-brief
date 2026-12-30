import { S } from "./smishing-timing";

/**
 * 화면의 큰 글씨를 되풀이하지 않고 내레이션처럼 이어 주는 자막.
 * @remotion/captions의 Caption과 같은 모양이라 SRT 내보내기나 음성 합성에 그대로 쓸 수 있다.
 * 내레이션(scripts/make-smishing-voice.mjs)도 이 문구와 시각을 읽는다. 바꾸면 다시 만든다.
 * 수치는 smishing-facts.ts에서 왔다. 하루 평균은 2,196,469건 ÷ 366일 ≈ 6,001건.
 */
export type SmishingCaption = {
  text: string;
  startMs: number;
  endMs: number;
  timestampMs: number | null;
  confidence: number | null;
  /** 노란색으로 짚는 말. text 안에 그대로 있어야 한다 */
  accent: string;
  /** 가운데 정렬 장면에서만 center */
  align: "left" | "center";
};

/** 장면 시작(초)에서 from~to초 사이에 보인다 */
const line = (
  scene: number,
  from: number,
  to: number,
  text: string,
  accent: string,
  align: SmishingCaption["align"] = "left",
): SmishingCaption => ({
  text,
  accent,
  align,
  startMs: Math.round((scene + from) * 1000),
  endMs: Math.round((scene + to) * 1000),
  timestampMs: null,
  confidence: null,
});

const step = (i: number) => S.steps + i * S.stepLength;

export const SMISHING_CAPTIONS: SmishingCaption[] = [
  line(
    0,
    0.2,
    3.3,
    "수분 크림이 30% 할인이라니, 솔깃하죠?",
    "30% 할인",
    "center",
  ),
  line(S.reveal, 0.4, 2.35, "이 광고, 어디서 왔을까요?", "어디서"),
  line(S.reveal, 2.4, 4.4, "모르는 번호가 보낸 문자였어요", "모르는 번호"),
  line(S.dialog, -0.35, 1.52, "주문하려면 앱부터 깔라네요", "앱부터"),
  line(S.trap, 0.25, 2.3, "할인을 내세워 앱 설치를 노려요", "앱 설치"),
  line(
    S.trap,
    2.45,
    4.7,
    "여기서 설치하지 않는 게 중요해요",
    "설치하지 않는 게",
  ),
  line(
    S.spread,
    0.6,
    2.95,
    "악성 앱이 깔리면 내 주소록을 이용해",
    "내 주소록",
    "center",
  ),
  line(
    S.spread,
    3.1,
    5.7,
    "지인에게 비슷한 문자를 보낼 수 있어요",
    "지인에게",
    "center",
  ),
  line(S.news, 0.7, 3.15, "한 해 동안 219만 건이 넘었어요", "219만 건"),
  line(S.news, 3.3, 5.5, "하루 평균 6천 건꼴이에요", "6천 건"),
  line(S.chart, 0.2, 2.88, "2022년엔 약 3만 7천 건이었는데", "3만 7천 건"),
  line(S.chart, 2.95, 5.5, "2024년엔 약 220만 건이에요", "220만 건"),
  line(
    S.types,
    0.3,
    2.75,
    "가장 많은 건 정부·공공기관 사칭이에요",
    "정부·공공기관",
  ),
  line(
    S.types,
    2.85,
    4.85,
    "청첩장이나 부고장으로도 속여요",
    "청첩장이나 부고장",
  ),
  line(S.words, 0.3, 1.85, "아무리 급한 내용이어도", "급한 내용", "center"),
  line(
    S.words,
    2.1,
    3.9,
    "할인이나 쿠폰을 준다고 해도",
    "할인이나 쿠폰",
    "center",
  ),
  line(
    S.words,
    3.95,
    6.45,
    "문자 대신 내가 직접 찾아가는 거예요",
    "내가 직접",
    "center",
  ),
  line(step(0), 0.35, 2.95, "통신부터 끊어 추가 피해를 막아요", "통신부터"),
  line(step(1), 0.25, 2.95, "내 휴대폰 말고 다른 전화를 쓰세요", "다른 전화"),
  line(step(2), 0.25, 2.95, "검사로 찾은 악성 앱은 바로 삭제해요", "바로 삭제"),
  line(
    step(3),
    0.25,
    2.95,
    "나 몰래 결제되거나 개통됐는지 살펴봐요",
    "나 몰래",
  ),
  line(S.end, 0.5, 3.6, "의심되면 누르기 전에 먼저 확인하세요", "먼저 확인"),
];
