import { useEffect, useMemo, useRef, useState } from "react";
import { follow, makePath } from "../../../src/map-camera";
import { GANGNAM_TO_HANGANG } from "../../../src/map-route";
import { Walker } from "../../../src/MapStory";
import { lose, tone, win } from "../sound";
import { Cover, Layout, Verdict, load, save, useTick } from "../ui";

const STEPS = 84; // 한 걸음에 50m
const KM = 4.2;
const LIGHTS = [16, 38, 62];
const PENALTY = 2;
const PLACES = [
  { name: "강남역", x: 2886, y: 1747, color: "#2F5BFF" },
  { name: "고속터미널역", x: 1566, y: 1250, color: "#25224d" },
  { name: "한강공원", x: 959, y: 819, color: "#F0512D" },
];

export const WalkGame: React.FC = () => {
  const path = useMemo(() => makePath(GANGNAM_TO_HANGANG), []);
  const [step, setStep] = useState(0);
  const [foot, setFoot] = useState<0 | 1>(0);
  const [begin, setBegin] = useState<number | null>(null);
  const [end, setEnd] = useState<number | null>(null);
  const [penalty, setPenalty] = useState(0);
  const [green, setGreen] = useState(0); // 이 걸음까지는 초록불
  const [trip, setTrip] = useState("");
  const [view, setView] = useState({ p: 0, now: 0, moving: 0 });
  const [best, setBest] = useState<number | null>(() => load("walk", null));
  const wait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);

  const light = LIGHTS.find((l) => l === step);
  const red = light !== undefined && green < light;
  const done = end !== null;
  const seconds =
    begin === null
      ? 0
      : ((end ?? Math.max(begin, view.now)) - begin) / 1000 + penalty;

  useTick((now, dt) => {
    setView((v) => {
      const p = v.p + (step / STEPS - v.p) * Math.min(1, dt * 9);
      const speed = Math.abs(p - v.p) / Math.max(dt, 0.001);
      return {
        p,
        now,
        moving:
          v.moving +
          (Math.min(1, speed * 14) - v.moving) * Math.min(1, dt * 12),
      };
    });
  });

  const press = (side: 0 | 1) => {
    if (done) {
      return;
    }
    if (red) {
      setTrip(`빨간불이에요. ${PENALTY}초 늘었어요.`);
      setPenalty((v) => v + PENALTY);
      lose();
      return;
    }
    if (side !== foot) {
      setTrip(foot === 0 ? "왼발 차례예요." : "오른발 차례예요.");
      tone(140, { length: 0.1, type: "square", gain: 0.06 });
      return;
    }
    const at = performance.now();
    const first = begin ?? at;
    if (begin === null) {
      setBegin(at);
    }
    const n = step + 1;
    setStep(n);
    setFoot(side === 0 ? 1 : 0);
    setTrip("");
    tone(side ? 260 : 220, { to: 90, length: 0.08, type: "sine", gain: 0.35 });
    if (LIGHTS.includes(n)) {
      wait.current = setTimeout(
        () => {
          setGreen(n);
          tone(988, { length: 0.25 });
        },
        900 + Math.random() * 1400,
      );
    }
    if (n === STEPS) {
      setEnd(at);
      win();
      const total = (at - first) / 1000 + penalty;
      if (best === null || total < best) {
        setBest(total);
        save("walk", total);
      }
    }
  };

  const again = () => {
    clearTimeout(wait.current);
    setStep(0);
    setFoot(0);
    setBegin(null);
    setEnd(null);
    setPenalty(0);
    setGreen(0);
    setTrip("");
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.key === "ArrowLeft" || e.key === "ArrowRight") &&
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault();
        if (!e.repeat) {
          press(e.key === "ArrowLeft" ? 0 : 1);
        }
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const camera = follow(path, view.p, 1, 3840);
  const line = path
    .until(view.p)
    .map((q) =>
      camera
        .project(q)
        .map((v) => v.toFixed(1))
        .join(" "),
    )
    .join(" L ");

  return (
    <Layout
      stage={
        <div className="fill">
          <Cover>
            <img
              src="./map.webp"
              alt=""
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: 3840,
                height: 2160,
                maxWidth: "none",
                transformOrigin: "0 0",
                transform: camera.transform,
              }}
            />
            <svg
              viewBox="0 0 1920 1080"
              style={{ position: "absolute", inset: 0 }}
            >
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d={`M ${line}`} stroke="#fff" strokeWidth={34} />
                <path d={`M ${line}`} stroke="#2F5BFF" strokeWidth={22} />
              </g>
              {PLACES.map((p) => {
                const [x, y] = camera.project([p.x, p.y]);
                return (
                  <g key={p.name} transform={`translate(${x} ${y})`}>
                    <circle
                      r={20}
                      fill={p.color}
                      stroke="#fff"
                      strokeWidth={8}
                    />
                    {p.name === "한강공원" ? (
                      <text y={74} textAnchor="middle" className="place">
                        {p.name}
                      </text>
                    ) : null}
                  </g>
                );
              })}
              {LIGHTS.map((l) => {
                const [x, y] = camera.project(path.point(l / STEPS));
                const go = step > l || green >= l;
                return (
                  <g key={l} transform={`translate(${x + 74} ${y - 96})`}>
                    <rect x={-6} y={40} width={12} height={62} fill="#25224d" />
                    <rect
                      x={-32}
                      y={-58}
                      width={64}
                      height={110}
                      rx={18}
                      fill="#25224d"
                      stroke="#fff"
                      strokeWidth={6}
                    />
                    <circle cy={-28} r={20} fill={go ? "#5b577f" : "#ff5a47"} />
                    <circle cy={22} r={20} fill={go ? "#4ce08f" : "#5b577f"} />
                  </g>
                );
              })}
            </svg>
            <Walker
              at={camera.project(path.point(view.p))}
              stride={view.p * 150}
              moving={view.moving}
              scale={1.25}
            />
          </Cover>
          <p className="credit">지도 © OpenStreetMap contributors</p>
          {done ? (
            <Verdict word="도착!" sub={`${seconds.toFixed(1)}초`} />
          ) : null}
        </div>
      }
    >
      <h2>왼발 오른발</h2>
      <p>
        강남역에서 한강공원까지 {KM}km를 걸어요. 왼발과 오른발을 번갈아 누르고,
        빨간불에는 멈추세요.
      </p>
      <p className="time">{seconds.toFixed(1)}초</p>
      <p className="say" aria-live="polite">
        {done
          ? `걸어서 52분 걸리는 길을 ${seconds.toFixed(1)}초에 왔어요.`
          : trip ||
            (red
              ? "빨간불! 기다리세요."
              : `${((step / STEPS) * KM).toFixed(2)}km 걸었어요.`)}
      </p>
      <div className="feet">
        {(["왼발", "오른발"] as const).map((n, i) => (
          <button
            key={n}
            type="button"
            className={!done && !red && foot === i ? "next" : ""}
            disabled={done}
            onPointerDown={() => press(i as 0 | 1)}
            onKeyDown={(e) =>
              e.key === "Enter" && !e.repeat ? press(i as 0 | 1) : undefined
            }
          >
            {n}
          </button>
        ))}
      </div>
      <div className="row">
        <button type="button" className={done ? "main" : ""} onClick={again}>
          다시 걷기
        </button>
        <span>
          {best === null
            ? "아직 기록이 없어요"
            : `최고 기록 ${best.toFixed(1)}초`}
        </span>
      </div>
      <p className="tiny">키보드는 왼쪽·오른쪽 화살표를 쓰세요.</p>
    </Layout>
  );
};
