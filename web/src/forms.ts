import type { CardNewsProps } from "../../src/CardNews";
import type { DataChartProps } from "../../src/DataChart";
import type { MapStoryProps } from "../../src/MapStory";
import type { NewsBriefProps } from "../../src/NewsBrief";
import type { ProductPromoProps } from "../../src/ProductPromo";
import type { ReelsCaptionProps } from "../../src/ReelsCaption";
import { GANGNAM_TO_HANGANG } from "../../src/map-route";

/** 사람이 고칠 수 있는 값만 모은 것. 주소에 담아 공유한다 */
export const FORMS = {
  news: {
    line1: "AI 반도체 수출",
    line2: "역대 최대",
    label: "반도체 수출액",
    value: 87,
    unit: "억 달러",
    growth: 21,
    days: 20,
  },
  chart: {
    title: "월별 신규 구독자 수",
    unit: "명",
    v1: 32,
    v2: 48,
    v3: 41,
    v4: 76,
    v5: 92,
  },
  reel: {
    hook1: "왜 이 영상,",
    hook2: "3초면 끝?",
    mark: "3초",
    body: "오늘의 핵심은 자막입니다",
    cta: "저장 · 팔로우",
  },
  cardnews: {
    cover: "하루 20분\n공부법",
    t1: "자리부터 정하기",
    a1: "매일 같은 자리에 앉기",
    b1: "책상에는 책 한 권만",
    t2: "20분 타이머 켜기",
    a2: "휴대폰은 손이 닿지 않는 곳에",
    b2: "타이머가 울리면 바로 멈추기",
    t3: "한 줄로 남기기",
    a3: "책을 덮고 떠올려 보기",
    b3: "오늘 배운 것 한 줄 쓰기",
    t4: "달력에 표시하기",
    a4: "끝낸 날마다 동그라미 하나",
    b4: "놓친 날은 다음 날 다시 시작",
  },
  promo: {
    product: "데일리 수분 크림",
    p1: "24시간 보습",
    p2: "민감성 테스트 완료",
    p3: "식물 유래 성분",
    price: 29000,
    discount: 30,
    color: "#0E5F6B",
  },
  map: { reverse: 0, pace: 81 },
};
export type Forms = typeof FORMS;
export type Id = keyof Forms;

export const sale = (price: number, discount: number) =>
  Math.round((price * (1 - discount / 100)) / 10) * 10;

/** 그림과 겹치지 않고 영상에 들어가는 길이. 한글 한 글자가 1이다 */
const ROOM: Record<string, number> = {
  line: 5.2,
  line1: 7.5,
  line2: 6.5,
  label: 7,
  title: 12,
  hook1: 9,
  hook2: 9,
  cta: 8,
  unit: 4,
  product: 10.4,
  p1: 9.4,
  p2: 9.4,
  p3: 9.4,
  cover: 5.4,
  t1: 9,
  t2: 9,
  t3: 9,
  t4: 9,
  a1: 15,
  a2: 15,
  a3: 15,
  a4: 15,
  b1: 15,
  b2: 15,
  b3: 15,
  b4: 15,
};

/** 영상에 들어가는 만큼만 남긴다 */
export const fit = (key: string, text: string) =>
  text
    .split("\n")
    .map((line) => {
      let left = ROOM[key] ?? 99;
      let out = "";
      for (const ch of line) {
        left -= /[\u1100-\uffff]/.test(ch) ? 1 : 0.6;
        if (left < 0) {
          break;
        }
        out += ch;
      }
      return out.trimEnd();
    })
    .join("\n");

const fitAll = <F extends object>(form: F): F =>
  Object.fromEntries(
    Object.entries(form).map(([k, v]) => [
      k,
      typeof v === "string" ? fit(k, v) : v,
    ]),
  ) as F;

/** 용기에 가리지 않게 두 줄로 나눈다. 띄어쓰기가 있으면 거기서 나눈다 */
const twoLines = (name: string) => {
  const words = name.split(" ");
  const half = Math.ceil(name.length / 2);
  const lines =
    words.length > 1
      ? [words[0], words.slice(1).join(" ")]
      : name.length > 5
        ? [name.slice(0, half), name.slice(half)]
        : [name];
  return lines.map((l) => fit("line", l)).join("\n");
};

const build = {
  news: (f: Forms["news"]): NewsBriefProps => ({
    title: "뉴스 브리핑",
    dateLabel: `${f.days}일 집계`,
    headline: [f.line1, f.line2].filter(Boolean),
    subheadline: `${f.value}${f.unit} · 전년 대비 +${f.growth}%`,
    stats: [
      {
        label: f.label,
        prefix: "",
        value: f.value,
        unit: f.unit,
        visual: "none",
      },
      {
        label: "전년 대비",
        prefix: "+",
        value: f.growth,
        unit: "%",
        visual: "up",
      },
      {
        label: "집계 기간",
        prefix: "",
        value: f.days,
        unit: "일",
        visual: "days",
      },
    ],
    growthPercent: f.growth,
    // 누구나 고칠 수 있는 화면이라 실제 기관 이름을 붙이지 않고 안내를 항상 보여 준다
    sources: ["직접 입력"],
    note: "연습용 영상 · 예시 수치",
    sound: true,
  }),
  chart: (f: Forms["chart"]): DataChartProps => {
    const values = [f.v1, f.v2, f.v3, f.v4, f.v5];
    return {
      title: f.title,
      period: "1~5월",
      unit: f.unit,
      bars: values.map((value, i) => ({ label: `${i + 1}월`, value })),
      highlightIndex: values.lastIndexOf(Math.max(...values)),
      source: "직접 입력한 예시",
      sound: true,
    };
  },
  reel: (f: Forms["reel"]): ReelsCaptionProps => {
    const hook = [f.hook1, f.hook2].filter((l) => l.trim());
    return {
      hook: hook.length ? hook : ["첫 문구"],
      hookHighlight: hook.some((l) => f.mark && l.includes(f.mark))
        ? f.mark
        : "",
      body: f.body.trim() || "내 문장",
      cta: f.cta || " ",
      sound: true,
    };
  },
  cardnews: (f: Forms["cardnews"]): CardNewsProps => ({
    slides: [
      { title: f.cover, bullets: [], visual: "clock" },
      { title: f.t1, bullets: [f.a1, f.b1].filter(Boolean), visual: "desk" },
      { title: f.t2, bullets: [f.a2, f.b2].filter(Boolean), visual: "timer" },
      { title: f.t3, bullets: [f.a3, f.b3].filter(Boolean), visual: "note" },
      {
        title: f.t4,
        bullets: [f.a4, f.b4].filter(Boolean),
        visual: "calendar",
      },
      { title: "저장 · 공유", bullets: [], visual: "share" },
    ],
    sound: true,
  }),
  promo: (f: Forms["promo"]): ProductPromoProps => ({
    product: twoLines(f.product.trim() || "내 크림"),
    points: [f.p1, f.p2, f.p3].filter(Boolean),
    listPrice: f.price,
    discount: f.discount,
    salePrice: sale(f.price, f.discount),
    cta: "지금 주문하기",
    jarColor: f.color,
    sound: true,
  }),
  map: (f: Forms["map"]): MapStoryProps => {
    const gangnam = { name: "강남역", x: 2886, y: 1747 };
    const hangang = { name: "한강공원", x: 959, y: 819 };
    return {
      map: "map-ground.webp",
      mapSize: { width: 3840, height: 2160 },
      start: f.reverse ? hangang : gangnam,
      stop: { name: "고속터미널역", x: 1566, y: 1250 },
      end: f.reverse ? gangnam : hangang,
      route: f.reverse ? [...GANGNAM_TO_HANGANG].reverse() : GANGNAM_TO_HANGANG,
      totalKm: 4.2,
      walkMinutes: Math.round(4200 / f.pace),
      credit: "지도 데이터 © OpenStreetMap contributors",
      sound: true,
    };
  },
};

export const toProps = <K extends Id>(id: K, form: Forms[K]) =>
  (build[id] as (f: Forms[K]) => Record<string, unknown>)(fitAll(form));

/** 숫자가 가질 수 있는 범위 */
export const RANGE: Record<string, [number, number]> = {
  value: [0, 999],
  growth: [1, 100],
  days: [1, 30],
  v1: [1, 999],
  v2: [1, 999],
  v3: [1, 999],
  v4: [1, 999],
  v5: [1, 999],
  price: [1000, 99000],
  discount: [5, 90],
  reverse: [0, 1],
  pace: [60, 110],
};

export const pack = (form: object) => encodeURIComponent(JSON.stringify(form));

/** 주소로 받은 값은 종류, 길이, 범위를 확인하고 쓴다 */
export const unpack = <K extends Id>(id: K, raw: string | null): Forms[K] => {
  const base: Record<string, string | number> = { ...FORMS[id] };
  try {
    const got = JSON.parse(decodeURIComponent(raw ?? "")) as Record<
      string,
      unknown
    >;
    for (const key of Object.keys(base)) {
      const v = got[key];
      if (
        typeof base[key] === "number" &&
        typeof v === "number" &&
        Number.isFinite(v)
      ) {
        const [a, b] = RANGE[key];
        base[key] = Math.min(b, Math.max(a, v));
      } else if (key === "color") {
        base[key] =
          typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : base[key];
      } else if (typeof base[key] === "string" && typeof v === "string") {
        base[key] = v.slice(0, 30);
      }
    }
  } catch {
    // 잘못된 주소면 처음 값으로 연다
  }
  return base as Forms[K];
};
