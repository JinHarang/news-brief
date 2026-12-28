import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import { CreamJar, PROMO_DEEP, jarOnScreen } from "./CreamJar";
import { T, glide, land, ramp } from "./promo-motion";

const font = loadFont({
  family: "Noto Sans KR",
  url: staticFile("fonts/NotoSansKR-VF.ttf"),
  weight: "100 900",
});

export type ProductPromoProps = {
  /** 줄바꿈은 \n 으로 넣는다 */
  product: string;
  points: string[];
  listPrice: number;
  discount: number;
  salePrice: number;
  cta: string;
  sound: boolean;
  /** 뚜껑과 라벨 색. 비우면 청록색 */
  jarColor?: string;
};

const INK = "#07323C";
const YELLOW = "#FFD84D";
const LEFT = 130;
const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

const Rise: React.FC<{
  t: number;
  from: number;
  children: React.ReactNode;
}> = ({ t, from, children }) => (
  // 받침이 잘리지 않도록 위아래에 여유를 둔 창 안에서 올라온다
  <div
    style={{ overflow: "hidden", whiteSpace: "nowrap", padding: "0.06em 0" }}
  >
    <div style={{ translate: `0 ${(1 - ramp(t, from, 0.7)) * 115}%` }}>
      {children}
    </div>
  </div>
);

const Hero: React.FC<{ t: number; product: string }> = ({ t, product }) => {
  const out = ramp(t, T.open, 0.4, Easing.in(Easing.cubic));
  if (out >= 1) {
    return null;
  }
  return (
    <div
      style={{
        position: "absolute",
        left: LEFT - 10,
        top: 540,
        translate: `${-out * 160}px -50%`,
        opacity: 1 - out,
        fontSize: 208,
        fontWeight: 900,
        lineHeight: 1.16,
        letterSpacing: "-0.045em",
        color: INK,
      }}
    >
      {product.split("\n").map((line, i) => (
        <Rise key={i} t={t} from={-0.5 + i * 0.12}>
          {line}
        </Rise>
      ))}
    </div>
  );
};

const Points: React.FC<{ t: number; points: string[] }> = ({ t, points }) => {
  const out = ramp(t, T.discount - 0.25, 0.28, Easing.in(Easing.cubic));
  if (t < T.points[0] || out >= 1) {
    return null;
  }
  return (
    <div
      style={{
        position: "absolute",
        left: LEFT,
        top: 540,
        translate: "0 -50%",
        opacity: 1 - out,
        display: "flex",
        flexDirection: "column",
        gap: 44,
        color: INK,
      }}
    >
      {points.map((point, i) => {
        const at = T.points[i] ?? T.points[T.points.length - 1];
        const pop = ramp(t, at, 0.45, land);
        return (
          <div
            key={i}
            style={{ display: "flex", alignItems: "center", gap: 32 }}
          >
            <svg
              viewBox="0 0 80 80"
              width={84}
              height={84}
              style={{ scale: pop, flexShrink: 0 }}
            >
              <circle cx={40} cy={40} r={40} fill={INK} />
              <path
                d="M23 41 L35 53 L58 28"
                fill="none"
                stroke={YELLOW}
                strokeWidth={8}
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                strokeDasharray="1 2"
                strokeDashoffset={1.02 - 1.02 * ramp(t, at + 0.2, 0.35, glide)}
              />
            </svg>
            <div
              style={{
                fontSize: 92,
                fontWeight: 900,
                letterSpacing: "-0.045em",
                lineHeight: 1.2,
              }}
            >
              <Rise t={t} from={at + 0.05}>
                {point}
              </Rise>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const Offer: React.FC<{
  t: number;
  listPrice: number;
  discount: number;
  salePrice: number;
}> = ({ t, listPrice, discount, salePrice }) => {
  if (t < T.discount) {
    return null;
  }
  const count = Math.round(
    discount * ramp(t, T.discount + 0.3, 0.75, Easing.out(Easing.cubic)),
  );
  const small = ramp(t, T.price - 0.1, 0.55, glide);
  const strike = ramp(t, T.price + 0.45, 0.3, glide);
  const drop = ramp(t, T.price + 0.5, 0.75, Easing.out(Easing.cubic));
  const price =
    Math.round((listPrice + (salePrice - listPrice) * drop) / 100) * 100;
  const dock = ramp(t, T.cta, 0.6, glide);
  return (
    <div
      style={{
        position: "absolute",
        left: LEFT,
        top: 0,
        transformOrigin: "0 0",
        translate: `0 ${dock * 222}px`,
        scale: 1 - 0.44 * dock,
        whiteSpace: "nowrap",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: interpolate(small, [0, 1], [300, 262]),
          transformOrigin: "0 0",
          scale:
            (0.86 + 0.14 * ramp(t, T.discount + 0.22, 0.5, land)) *
            (1 - 0.6 * small),
          opacity: ramp(t, T.discount + 0.22, 0.12),
          display: "flex",
          alignItems: "baseline",
          gap: 34,
          fontWeight: 900,
          color: YELLOW,
          lineHeight: 1.2,
          letterSpacing: "-0.05em",
        }}
      >
        <span style={{ fontSize: 400 }}>{count}%</span>
        <span style={{ fontSize: 150, color: "#FFFFFF" }}>할인</span>
      </div>
      <div
        style={{
          position: "absolute",
          left: 560,
          top: 324,
          fontSize: 96,
          fontWeight: 700,
          lineHeight: 1.2,
          letterSpacing: "-0.03em",
          color: "#A9D3D8",
          opacity: ramp(t, T.price + 0.15, 0.25),
        }}
      >
        {won(listPrice)}
        <div
          style={{
            position: "absolute",
            left: -10,
            top: "52%",
            height: 9,
            borderRadius: 5,
            width: `calc(${strike * 100}% + ${20 * strike}px)`,
            backgroundColor: "#FF7A5C",
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: -8,
          top: 452,
          fontSize: 290,
          fontWeight: 900,
          lineHeight: 1.2,
          letterSpacing: "-0.05em",
          color: "#FFFFFF",
          opacity: ramp(t, T.price + 0.45, 0.12),
          transformOrigin: "0 60%",
          scale:
            1 +
            0.05 *
              Math.sin(Math.PI * ramp(t, T.price + 1.1, 0.35, Easing.linear)),
        }}
      >
        {won(price)}
      </div>
    </div>
  );
};

const Order: React.FC<{ t: number; product: string; cta: string }> = ({
  t,
  product,
  cta,
}) => {
  if (t < T.cta) {
    return null;
  }
  const pop = ramp(t, T.close, 0.45, land);
  // 박자(0.5초)마다 한 번씩 눌러 보라고 두근거린다
  const beat = t > T.close + 0.5 ? (t % 0.5) / 0.5 : 1;
  const pulse = 1 + 0.045 * Math.exp(-beat * 5) * (1 - beat);
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: LEFT - 4,
          top: 178,
          fontSize: 128,
          fontWeight: 900,
          lineHeight: 1.2,
          letterSpacing: "-0.045em",
          color: "#FFFFFF",
        }}
      >
        <Rise t={t} from={T.cta + 0.2}>
          {product.replace("\n", " ")}
        </Rise>
      </div>
      <div
        style={{
          position: "absolute",
          left: LEFT,
          top: 790,
          display: "flex",
          alignItems: "center",
          gap: 30,
          padding: "0 64px",
          height: 140,
          borderRadius: 70,
          backgroundColor: YELLOW,
          color: INK,
          fontSize: 66,
          fontWeight: 900,
          letterSpacing: "-0.03em",
          transformOrigin: "50% 50%",
          scale: pop * pulse,
        }}
      >
        <span style={{ translate: "0 -2px" }}>{cta}</span>
        <svg
          viewBox="0 0 60 48"
          width={60}
          height={48}
          style={{ translate: `${8 * Math.exp(-beat * 4)}px 0` }}
        >
          <path
            d="M4 24 H54 M35 5 L54 24 L35 43"
            fill="none"
            stroke={INK}
            strokeWidth={8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </>
  );
};

export const ProductPromo: React.FC<ProductPromoProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { delayRender, continueRender } = useDelayRender();
  const [ready, setReady] = useState(false);
  // 용기 라벨을 그리기 전에 글꼴이 준비되어야 한다
  const [handle] = useState(() => delayRender("글꼴 불러오기"));
  useEffect(() => {
    font.then(() => {
      setReady(true);
      continueRender(handle);
    });
  }, [continueRender, handle]);

  const expected =
    Math.round((props.listPrice * (1 - props.discount / 100)) / 10) * 10;
  if (expected !== props.salePrice) {
    console.warn(
      `할인가 확인 필요: 계산값 ${expected}원, 입력값 ${props.salePrice}원`,
    );
  }

  const t = frame / fps;
  const center = jarOnScreen(t);
  const wipe =
    ramp(t, T.discount - 0.1, 0.55, glide) * Math.hypot(width, height);
  return (
    <AbsoluteFill
      style={{ backgroundColor: "#CDEBEC", fontFamily: "Noto Sans KR" }}
    >
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${center.x * 100}% 38%, #F3FBFA 0%, #CFECED 42%, #A6D9DE 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          clipPath: `circle(${wipe}px at ${center.x * 100}% ${center.y * 100}%)`,
          background: `radial-gradient(circle at ${center.x * 100}% 42%, #17707C 0%, #0B4A56 38%, ${PROMO_DEEP} 100%)`,
        }}
      />
      {ready ? (
        <CreamJar
          time={t}
          name={props.product.replace("\n", " ")}
          color={props.jarColor}
        />
      ) : null}
      <Hero t={t} product={props.product} />
      <Points t={t} points={props.points} />
      <Offer
        t={t}
        listPrice={props.listPrice}
        discount={props.discount}
        salePrice={props.salePrice}
      />
      <Order t={t} product={props.product} cta={props.cta} />
      {props.sound ? <Audio src={staticFile("audio/promo-theme.wav")} /> : null}
    </AbsoluteFill>
  );
};
