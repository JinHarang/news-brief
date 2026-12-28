import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  Leaves,
  Product,
  Softboxes,
  makeLabel,
  makeParts,
} from "../../../src/CreamJar";
import { tone } from "../sound";
import { Layout } from "../ui";

export const COLORS = [
  { name: "청록", value: "#0E5F6B" },
  { name: "자두", value: "#6B2347" },
  { name: "귤", value: "#D9661F" },
  { name: "숲", value: "#2C6A3F" },
  { name: "밤하늘", value: "#25224D" },
];

type View = { yaw: number; pitch: number; open: boolean; leaves: boolean };

const Scene: React.FC<{
  view: React.RefObject<View>;
  name: string;
  color: string;
  onLid: () => void;
}> = ({ view, name, color, onLid }) => {
  const parts = useMemo(makeParts, []);
  const label = useMemo(() => makeLabel(name, color), [name, color]);
  useEffect(() => () => label.dispose(), [label]);
  const [s, set] = useState({ yaw: 0, pitch: 0.3, open: 0, leaf: 0, t: 0 });
  useFrame(({ clock }, dt) =>
    set((p) => {
      const k = Math.min(1, dt * 9);
      const v = view.current;
      const go = (from: number, to: number) =>
        from + Math.sign(to - from) * Math.min(Math.abs(to - from), dt * 1.4);
      return {
        yaw: p.yaw + (v.yaw - p.yaw) * k,
        pitch: p.pitch + (v.pitch - p.pitch) * k,
        open: go(p.open, v.open ? 1 : 0),
        leaf: go(p.leaf, v.leaves ? 1 : 0),
        t: clock.elapsedTime,
      };
    }),
  );
  const lift = s.open * s.open * (3 - 2 * s.open);
  return (
    <group position={[0, -0.95, 0]} rotation={[s.pitch, 0, 0]}>
      {/* 연 뚜껑이 화면 안에 머물도록 영상보다 낮게 든다 */}
      <Product
        time={0}
        parts={parts}
        label={label}
        color={color}
        yaw={s.yaw}
        open={lift * 0.26}
        bare
        onLid={onLid}
      />
      {s.leaf > 0.01 ? (
        // 잎이 자라는 구간(6.4~7.7초)을 버튼으로 앞뒤로 재생한다
        <group rotation={[0, Math.sin(s.t * 0.5) * 0.05, 0]}>
          <Leaves time={6.4 + s.leaf * 1.3} geometry={parts.leaf} />
        </group>
      ) : null}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <circleGeometry args={[2.3, 64]} />
        <meshBasicMaterial color="#25224d" transparent opacity={0.14} />
      </mesh>
    </group>
  );
};

export const JarStudio: React.FC<{
  onMake: (name: string, color: string) => void;
}> = ({ onMake }) => {
  const [name, setName] = useState("데일리 수분 크림");
  const [color, setColor] = useState(COLORS[0].value);
  const [open, setOpen] = useState(false);
  const [leaves, setLeaves] = useState(false);
  const [ready, setReady] = useState(false);
  const view = useRef<View>({
    yaw: -0.3,
    pitch: 0.3,
    open: false,
    leaves: false,
  });
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  useEffect(() => {
    view.current.open = open;
    view.current.leaves = leaves;
  }, [open, leaves]);
  useEffect(() => {
    // 라벨은 그림으로 굽기 때문에 글꼴이 먼저 있어야 한다
    document.fonts
      .load('800 100px "Noto Sans KR"', "크림")
      .finally(() => setReady(true));
  }, []);
  const lid = () => {
    if ((drag.current?.moved ?? 0) > 8) {
      return;
    }
    tone(open ? 300 : 420, {
      to: open ? 160 : 840,
      length: 0.16,
      type: "sine",
      gain: 0.35,
    });
    setOpen(!open);
  };
  return (
    <Layout
      stage={
        <div
          className="fill mint grab"
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, y: e.clientY, moved: 0 };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || !e.buttons) {
              return;
            }
            const dx = e.clientX - d.x;
            const dy = e.clientY - d.y;
            view.current.yaw += dx * 0.01;
            view.current.pitch = Math.min(
              1.1,
              Math.max(0.05, view.current.pitch + dy * 0.005),
            );
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              moved: d.moved + Math.abs(dx) + Math.abs(dy),
            };
          }}
        >
          {ready ? (
            <Canvas
              dpr={[1, 2]}
              camera={{ fov: 13, position: [0, 0, 24.2] }}
              onCreated={({ gl }) => {
                gl.toneMapping = THREE.NeutralToneMapping;
              }}
            >
              <Softboxes />
              <directionalLight position={[-4, 6, 5]} intensity={0.9} />
              <Scene
                view={view}
                name={name.trim() || " "}
                color={color}
                onLid={lid}
              />
            </Canvas>
          ) : null}
        </div>
      }
    >
      <h2>크림 열어 보기</h2>
      <p>
        용기를 끌면 돌아가고, 뚜껑을 누르면 열려요. 이름과 색을 바꿔 나만의
        크림을 만들어 보세요.
      </p>
      <label className="field">
        <span>크림 이름</span>
        <input
          type="text"
          maxLength={14}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <Swatches value={color} onChange={setColor} />
      <div className="row">
        <button
          type="button"
          onClick={() => {
            drag.current = null;
            lid();
          }}
        >
          {open ? "뚜껑 닫기" : "뚜껑 열기"}
        </button>
        <button
          type="button"
          aria-pressed={leaves}
          onClick={() => setLeaves(!leaves)}
        >
          {leaves ? "잎 거두기" : "잎 피우기"}
        </button>
      </div>
      <div className="row">
        <button
          type="button"
          className="main"
          disabled={!name.trim()}
          onClick={() => onMake(name.trim(), color)}
        >
          이 크림으로 광고 만들기
        </button>
      </div>
      <p className="tiny">코드로 그린 가상 제품이에요. 주문할 수 없어요.</p>
    </Layout>
  );
};

export const Swatches: React.FC<{
  value: string;
  onChange: (v: string) => void;
}> = ({ value, onChange }) => (
  <fieldset className="swatches">
    <legend>뚜껑 색</legend>
    {COLORS.map((c) => (
      <label key={c.value} style={{ backgroundColor: c.value }}>
        <input
          type="radio"
          name="jar"
          checked={value === c.value}
          onChange={() => onChange(c.value)}
        />
        <span className="sr">{c.name}</span>
      </label>
    ))}
  </fieldset>
);
