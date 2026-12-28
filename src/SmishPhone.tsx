import { ThreeCanvas } from "@remotion/three";
import { useMemo } from "react";
import * as THREE from "three";
import { Leaves, Product, Softboxes, makeLabel, makeParts } from "./CreamJar";
import { glide, land, ramp } from "./promo-motion";
import { S } from "./smishing-timing";

export const INK = "#0E1A2B";
export const RED = "#E0423A";
export const YELLOW = "#FFD43B";
export const PAPER = "#FFFFFF";
const TEAL = "#0E5F6B";
const PALE = "#D9F1F1";

export const PHONE = { w: 520, h: 1060 };

/** 특정 회사 제품을 본뜨지 않은 단순한 휴대폰 */
export const Phone: React.FC<{
  x: number;
  y: number;
  scale: number;
  yaw?: number;
  roll?: number;
  children: React.ReactNode;
}> = ({ x, y, scale, yaw = 0, roll = 0, children }) => (
  <div
    style={{
      position: "absolute",
      left: x - PHONE.w / 2,
      top: y - PHONE.h / 2,
      width: PHONE.w,
      height: PHONE.h,
      transform: `perspective(2400px) scale(${scale}) rotateY(${yaw}deg) rotateZ(${roll}deg)`,
      borderRadius: 74,
      backgroundColor: "#101B2C",
      boxShadow: `0 0 0 3px #3A4B66, ${-yaw * 1.6}px 50px 90px rgba(6,14,28,.38)`,
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 15,
        borderRadius: 60,
        overflow: "hidden",
        backgroundColor: PAPER,
      }}
    >
      {children}
    </div>
  </div>
);

const Bar: React.FC<{ color?: string; plane?: number }> = ({
  color = INK,
  plane = 0,
}) => (
  <div
    style={{
      position: "absolute",
      left: 38,
      right: 34,
      top: 20,
      height: 34,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      color,
      fontSize: 25,
      fontWeight: 700,
    }}
  >
    <span>2:10</span>
    <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
      {plane > 0 ? (
        <Plane size={28} color={color} style={{ scale: plane }} />
      ) : (
        <svg width={30} height={22} viewBox="0 0 30 22" fill={color}>
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              x={i * 8}
              y={15 - i * 5}
              width={5}
              height={7 + i * 5}
              rx={1.5}
            />
          ))}
        </svg>
      )}
      <svg width={42} height={22} viewBox="0 0 42 22">
        <rect
          x={1.5}
          y={1.5}
          width={34}
          height={19}
          rx={5}
          fill="none"
          stroke={color}
          strokeWidth={3}
        />
        <rect x={5.5} y={5.5} width={20} height={11} rx={2} fill={color} />
        <rect x={38} y={7} width={4} height={8} rx={2} fill={color} />
      </svg>
    </span>
  </div>
);

export const Plane: React.FC<{
  size: number;
  color: string;
  style?: React.CSSProperties;
}> = ({ size, color, style }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={style}>
    <path
      fill={color}
      d="M24 3 C26.6 3 27.6 7 27.6 11 V18.5 L44 29 V33.4 L27.6 28.4 V37.4 L33 41.6 V45 L24 42.6 L15 45 V41.6 L20.4 37.4 V28.4 L4 33.4 V29 L20.4 18.5 V11 C20.4 7 21.4 3 24 3 Z"
    />
  </svg>
);

/** 제품 광고(ProductPromo)와 같은 크림. 여기서는 미끼로 나온다 */
const Jar: React.FC<{ t: number }> = ({ t }) => {
  const parts = useMemo(makeParts, []);
  const label = useMemo(() => makeLabel("데일리 수분 크림"), []);
  return (
    <ThreeCanvas
      width={490}
      height={470}
      gl={{ antialias: true, alpha: true }}
      dpr={3}
      camera={{ fov: 12, position: [0, 0, 24.2] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
      }}
      style={{ position: "absolute", left: 0, top: 400 }}
    >
      <Softboxes />
      <directionalLight position={[-4, 6, 5]} intensity={0.9} />
      <group position={[0, -1.5, 0]} rotation={[0.24, 0, 0]} scale={1.12}>
        <Product
          time={t}
          parts={parts}
          label={label}
          open={0}
          yaw={-0.5 + t * 0.075}
          bare
        />
        <Leaves time={7.6} geometry={parts.leaf} />
      </group>
    </ThreeCanvas>
  );
};

export const AdScreen: React.FC<{ t: number }> = ({ t }) => {
  const press = ramp(t, S.tap, 0.12) - ramp(t, S.tap + 0.14, 0.2);
  const dialog = ramp(t, S.dialog, 0.4);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(420px 420px at 50% 62%, #FFFFFF, ${PALE} 100%)`,
        color: "#07323C",
      }}
    >
      <Bar color="#07323C" />
      <div style={{ position: "absolute", left: 34, top: 92 }}>
        <div
          style={{ fontSize: 48, fontWeight: 900, letterSpacing: "-0.04em" }}
        >
          데일리 수분 크림
        </div>
        <div
          style={{
            fontSize: 196,
            fontWeight: 900,
            lineHeight: 1,
            letterSpacing: "-0.06em",
            marginLeft: -8,
          }}
        >
          30%
        </div>
        <div style={{ fontSize: 38, fontWeight: 700, marginTop: 8 }}>
          <s style={{ opacity: 0.55 }}>29,000원</s> 20,300원
        </div>
      </div>
      {t < S.spread + 1 ? <Jar t={t} /> : null}
      <div
        style={{
          position: "absolute",
          left: 34,
          right: 34,
          bottom: 48,
          height: 104,
          borderRadius: 52,
          backgroundColor: TEAL,
          color: PAPER,
          display: "grid",
          placeItems: "center",
          fontSize: 44,
          fontWeight: 900,
          scale: String(1 - press * 0.06),
        }}
      >
        지금 주문하기
      </div>
      {dialog > 0 ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: `rgba(7,20,34,${0.62 * dialog})`,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 34,
              right: 34,
              top: 330,
              padding: "44px 36px 36px",
              borderRadius: 34,
              backgroundColor: PAPER,
              color: INK,
              opacity: dialog,
              scale: String(0.8 + 0.2 * ramp(t, S.dialog, 0.45, land)),
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontSize: 44,
                fontWeight: 900,
                lineHeight: 1.32,
                letterSpacing: "-0.03em",
              }}
            >
              할인을 받으려면
              <br />
              앱을 설치하세요
            </div>
            <div
              style={{
                marginTop: 34,
                padding: "20px 0 24px",
                borderRadius: 22,
                backgroundColor: t > S.trap ? RED : TEAL,
                color: PAPER,
                fontSize: 42,
                fontWeight: 900,
              }}
            >
              설치
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export const MessageScreen: React.FC<{
  t: number;
  from: number;
  deleted?: number;
  mark?: number;
}> = ({ t, from, deleted = 0, mark = 0 }) => {
  const pop = ramp(t, from, 0.45, land);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "#EEF2F7",
        color: INK,
      }}
    >
      <Bar />
      <div
        style={{
          position: "absolute",
          top: 78,
          left: 0,
          right: 0,
          textAlign: "center",
          paddingBottom: 22,
          borderBottom: "2px solid #D5DDE8",
        }}
      >
        <svg width={84} height={84} viewBox="0 0 84 84">
          <circle cx={42} cy={42} r={42} fill="#B7C3D4" />
          <circle cx={42} cy={33} r={14} fill={PAPER} />
          <path d="M16 71 C18 52 66 52 68 71 Z" fill={PAPER} />
        </svg>
        <div style={{ fontSize: 34, fontWeight: 800 }}>모르는 번호</div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 26,
          top: 270,
          width: 410,
          padding: "28px 30px 32px",
          borderRadius: "34px 34px 34px 8px",
          backgroundColor: PAPER,
          fontSize: 38,
          fontWeight: 700,
          lineHeight: 1.42,
          letterSpacing: "-0.02em",
          transformOrigin: "0 100%",
          scale: String(pop * (1 - 0.4 * deleted)),
          opacity: 1 - deleted,
          translate: `${-deleted * 420}px 0`,
        }}
      >
        할인 쿠폰 도착!
        <br />
        수분 크림 30%,
        <br />
        오늘만 주문 가능
        <div
          style={{
            position: "relative",
            marginTop: 16,
            color: "#1F5FE0",
            textDecoration: "underline",
            textUnderlineOffset: 6,
          }}
        >
          cream-30.example
          {mark > 0 ? (
            <svg
              viewBox="0 0 380 90"
              width={380}
              height={90}
              style={{
                position: "absolute",
                left: -24,
                top: -16,
                overflow: "visible",
              }}
            >
              <path
                d="M196 4 C60 -4 4 20 6 47 C8 82 110 88 214 85 C330 82 378 66 374 41 C370 12 262 2 150 12"
                fill="none"
                stroke={RED}
                strokeWidth={9}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1 2"
                strokeDashoffset={1.02 * (1 - mark)}
              />
            </svg>
          ) : null}
        </div>
      </div>
      {deleted > 0.5 ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 460,
            textAlign: "center",
            fontSize: 40,
            fontWeight: 800,
            opacity: (deleted - 0.5) * 2,
          }}
        >
          <Check size={150} p={(deleted - 0.5) * 2} />
          <div style={{ marginTop: 18 }}>문자를 삭제했어요</div>
        </div>
      ) : null}
    </div>
  );
};

export const Check: React.FC<{ size: number; p: number }> = ({ size, p }) => (
  <svg width={size} height={size} viewBox="0 0 80 80">
    <circle cx={40} cy={40} r={40} fill="#12805C" />
    <path
      d="M22 41 L35 54 L59 28"
      fill="none"
      stroke={PAPER}
      strokeWidth={8}
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={1}
      strokeDasharray="1 2"
      strokeDashoffset={1.02 * (1 - p)}
    />
  </svg>
);

/** 할 일 네 가지를 휴대폰 화면으로 보여 준다. t는 각 카드 안의 시간(초) */
export const StepScreen: React.FC<{ index: number; t: number }> = ({
  index,
  t,
}) => {
  const on = ramp(t, 0.75, 0.35, glide);
  const base: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    color: INK,
    backgroundColor: "#EEF2F7",
  };
  const row: React.CSSProperties = {
    margin: "0 30px 22px",
    padding: "26px 28px",
    borderRadius: 28,
    backgroundColor: PAPER,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    fontSize: 36,
    fontWeight: 800,
  };
  if (index === 0) {
    return (
      <div style={base}>
        <Bar plane={on} />
        <div style={{ display: "grid", placeItems: "center", paddingTop: 230 }}>
          <div
            style={{
              width: 300,
              height: 300,
              borderRadius: 150,
              display: "grid",
              placeItems: "center",
              backgroundColor: on > 0.5 ? "#1F5FE0" : "#C9D3E1",
              scale: String(1 + 0.08 * Math.sin(Math.PI * on)),
            }}
          >
            <Plane size={180} color={PAPER} style={{ rotate: "45deg" }} />
          </div>
          <div style={{ fontSize: 46, fontWeight: 900, marginTop: 40 }}>
            비행기 모드
          </div>
          <div
            style={{
              marginTop: 36,
              width: 170,
              height: 92,
              borderRadius: 46,
              backgroundColor: on > 0.5 ? "#1F5FE0" : "#AEBBCD",
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 9,
                left: 9 + 78 * on,
                width: 74,
                height: 74,
                borderRadius: 37,
                backgroundColor: PAPER,
              }}
            />
          </div>
        </div>
      </div>
    );
  }
  if (index === 1) {
    const typed = "112".slice(0, Math.max(0, Math.floor((t - 0.35) / 0.17)));
    return (
      <div style={{ ...base, backgroundColor: INK, color: PAPER }}>
        <Bar color={PAPER} />
        <div
          style={{
            position: "absolute",
            top: 100,
            width: "100%",
            textAlign: "center",
            fontSize: 150,
            fontWeight: 900,
          }}
        >
          {typed}&nbsp;
        </div>
        <div
          style={{
            position: "absolute",
            top: 330,
            left: 40,
            right: 40,
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 18,
            justifyItems: "center",
          }}
        >
          {[..."123456789*0#"].map((n) => {
            const hit =
              (n === "1" && t > 0.52 && t < 0.82) ||
              (n === "2" && t > 0.86 && t < 1);
            return (
              <div
                key={n}
                style={{
                  width: 112,
                  height: 96,
                  borderRadius: 34,
                  display: "grid",
                  placeItems: "center",
                  fontSize: 48,
                  fontWeight: 700,
                  backgroundColor: hit ? "#5C789F" : "#22344E",
                }}
              >
                {n}
              </div>
            );
          })}
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 60,
            left: 175,
            width: 140,
            height: 140,
            borderRadius: 70,
            backgroundColor: "#12805C",
            display: "grid",
            placeItems: "center",
            scale: String(
              1 + 0.1 * Math.max(0, Math.sin((t - 1) * 9)) * (t > 1 ? 1 : 0),
            ),
          }}
        >
          <svg width={70} height={70} viewBox="0 0 48 48">
            <path
              fill={PAPER}
              d="M13 4 L20 14 L15.5 19 C18 25 23 30 29 32.5 L34 28 L44 35 C44 41 39 45 34 44.5 C18 43 5 30 3.5 14 C3 9 7 4 13 4 Z"
            />
          </svg>
        </div>
      </div>
    );
  }
  if (index === 2) {
    const scan = ramp(t, 0.3, 0.9, glide);
    const gone = ramp(t, 1.35, 0.4, glide);
    return (
      <div style={base}>
        <Bar plane={1} />
        <div
          style={{ padding: "96px 34px 28px", fontSize: 46, fontWeight: 900 }}
        >
          앱 검사
        </div>
        {["사진", "지도", "할인 쿠폰", "메모", "날씨"].map((name, i) => {
          const bad = i === 2;
          const found = bad && scan > 0.55;
          return (
            <div
              key={name}
              style={{
                ...row,
                height: 128,
                boxSizing: "border-box",
                backgroundColor: found ? "#FCE1DF" : PAPER,
                opacity: bad ? 1 - gone : 1,
                translate: bad ? `${-gone * 520}px 0` : undefined,
              }}
            >
              {name}
              <span
                style={{
                  color: found ? "#B3261E" : "#12805C",
                  opacity: scan > (i + 0.6) / 5 ? 1 : 0,
                }}
              >
                {bad ? "악성 앱" : "정상"}
              </span>
            </div>
          );
        })}
        {scan < 1 ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 180 + scan * 760,
              height: 8,
              backgroundColor: "#1F5FE0",
              opacity: scan > 0 ? 1 : 0,
            }}
          />
        ) : null}
        {gone > 0.4 ? (
          <div
            style={{
              position: "absolute",
              left: 34,
              top: 482,
              height: 128,
              display: "flex",
              alignItems: "center",
              gap: 20,
              fontSize: 40,
              fontWeight: 900,
              color: "#12805C",
              opacity: (gone - 0.4) / 0.6,
            }}
          >
            <Check size={64} p={gone} /> 삭제했어요
          </div>
        ) : null}
      </div>
    );
  }
  return (
    <div style={base}>
      <Bar />
      <div style={{ padding: "96px 34px 28px", fontSize: 46, fontWeight: 900 }}>
        확인할 것
      </div>
      {["소액결제 내역", "내 명의 휴대폰", "내 계좌", "인증서 재발급"].map(
        (name, i) => (
          <div
            key={name}
            style={{ ...row, height: 146, boxSizing: "border-box" }}
          >
            {name}
            <span style={{ scale: String(ramp(t, 0.5 + i * 0.3, 0.3, land)) }}>
              <Check size={62} p={ramp(t, 0.6 + i * 0.3, 0.25)} />
            </span>
          </div>
        ),
      )}
    </div>
  );
};

/** 악성 앱이 깔린 화면 */
export const InfectedScreen: React.FC = () => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      backgroundColor: RED,
      color: PAPER,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 40,
      fontSize: 104,
      fontWeight: 900,
      letterSpacing: "-0.04em",
    }}
  >
    <svg width={280} height={260} viewBox="0 0 140 130">
      <path
        d="M70 8 L134 122 H6 Z"
        fill={PAPER}
        stroke={PAPER}
        strokeWidth={12}
        strokeLinejoin="round"
      />
      <path
        d="M70 46 V84"
        stroke={RED}
        strokeWidth={14}
        strokeLinecap="round"
      />
      <circle cx={70} cy={106} r={8} fill={RED} />
    </svg>
    악성 앱
  </div>
);
