import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { ChipModel, Studio } from "../../../src/Chip";
import { lose, tone, win } from "../sound";
import { Layout, Verdict, load, save } from "../ui";

const NOTES = [392, 440, 523, 587, 659, 784];
const NAMES = [
  "왼쪽 위",
  "왼쪽 가운데",
  "왼쪽 아래",
  "오른쪽 위",
  "오른쪽 가운데",
  "오른쪽 아래",
];
const START = -0.35;

const Scene: React.FC<{
  glow: React.RefObject<number[]>;
  turn: React.RefObject<number>;
  onStack: (i: number) => void;
}> = ({ glow, turn, onStack }) => {
  const [view, setView] = useState({
    time: 0,
    turn: START,
    lit: [0, 0, 0, 0, 0, 0],
  });
  const eased = useRef(START);
  useFrame(({ clock }, dt) => {
    eased.current += (turn.current - eased.current) * Math.min(1, dt * 10);
    glow.current = glow.current.map((v) => Math.max(0, v - dt * 2.4));
    setView({
      time: clock.elapsedTime,
      turn: eased.current,
      lit: glow.current.map((v) => Math.min(1, v)),
    });
  });
  return <ChipModel {...view} onStack={onStack} />;
};

export const ChipMemory: React.FC = () => {
  const glow = useRef([0, 0, 0, 0, 0, 0]);
  const turn = useRef(START);
  const drag = useRef<number | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<
    "idle" | "show" | "answer" | "good" | "over"
  >("idle");
  const [best, setBest] = useState(() => load("chip", 0));

  const flash = (i: number) => {
    glow.current[i] = 1.25;
    tone(NOTES[i], { length: 0.35 });
  };

  const next = (prev: number[]) => {
    setOrder([...prev, Math.floor(Math.random() * 6)]);
    setStep(0);
    setPhase("show");
  };

  // 새 순서를 하나씩 켜서 보여 준다
  useEffect(() => {
    if (phase !== "show") {
      return;
    }
    const gap = Math.max(380, 720 - order.length * 35);
    const timers = order.map((n, i) =>
      setTimeout(() => flash(n), 600 + i * gap),
    );
    timers.push(setTimeout(() => setPhase("answer"), 600 + order.length * gap));
    return () => timers.forEach(clearTimeout);
  }, [phase, order]);

  useEffect(() => {
    if (phase !== "good") {
      return;
    }
    const id = setTimeout(() => next(order), 900);
    return () => clearTimeout(id);
  }, [phase, order]);

  const press = (i: number) => {
    if (phase === "show" || phase === "good") {
      return;
    }
    flash(i);
    if (phase !== "answer") {
      return;
    }
    if (order[step] !== i) {
      lose();
      setPhase("over");
      return;
    }
    if (step + 1 < order.length) {
      setStep(step + 1);
      return;
    }
    win();
    if (order.length > best) {
      setBest(order.length);
      save("chip", order.length);
    }
    setPhase("good");
  };

  const say = {
    idle: "시작을 누르고 불빛 순서를 기억하세요.",
    show: "잘 보세요.",
    answer: `켜진 순서대로 누르세요. ${step} / ${order.length}`,
    good: "맞았어요! 하나 더 늘어나요.",
    over: `${NAMES[order[step]] ?? ""} 차례였어요. ${order.length - 1}개까지 맞혔어요.`,
  }[phase];

  return (
    <Layout
      stage={
        <div
          className="fill navy grab"
          onPointerDown={(e) => {
            drag.current = e.clientX;
          }}
          onPointerMove={(e) => {
            if (drag.current !== null && e.buttons) {
              turn.current += (e.clientX - drag.current) * 0.009;
              drag.current = e.clientX;
            }
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
        >
          <Canvas
            dpr={[1, 2]}
            camera={{ fov: 28, position: [0, 9.4, 8.2] }}
            onCreated={({ camera, scene }) => {
              scene.environmentIntensity = 0.42;
              camera.lookAt(0, 0, 0);
            }}
          >
            <Studio />
            <ambientLight intensity={0.25} />
            <directionalLight
              position={[-4, 7, 3]}
              intensity={1.3}
              color="#DCE7FF"
            />
            <pointLight
              position={[4, 2.5, -3]}
              intensity={38}
              color="#E0423A"
            />
            <Scene glow={glow} turn={turn} onStack={press} />
          </Canvas>
          {phase === "good" ? (
            <Verdict word="정답" sub={`${order.length}개`} />
          ) : null}
        </div>
      }
    >
      <h2>칩 불빛 외우기</h2>
      <p>메모리 칩으로 하는 기억력 놀이예요. 칩을 끌면 돌아가요.</p>
      <p className="say" aria-live="polite">
        {say}
      </p>
      <div className="pads" role="group" aria-label="메모리 6개">
        {[0, 3, 1, 4, 2, 5].map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => press(i)}
            disabled={phase === "show"}
          >
            {NAMES[i]}
          </button>
        ))}
      </div>
      <div className="row">
        <button
          type="button"
          className="main"
          disabled={phase === "show" || phase === "good"}
          onClick={() => {
            turn.current = START;
            next([]);
          }}
        >
          {phase === "idle" ? "시작" : "처음부터"}
        </button>
        <span>최고 기록 {best}개</span>
      </div>
    </Layout>
  );
};
