import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { useVideoConfig } from "remotion";
import * as THREE from "three";
import { T, glide, keys, land, ramp } from "./promo-motion";

const DEEP = "#07323C";
const TEAL = "#0E5F6B";

/** 제품 촬영용 소프트박스 조명을 직접 배치한다 */
export const Softboxes: React.FC = () => {
  const gl = useThree((s) => s.gl);
  const texture = useMemo(() => {
    const room = new THREE.Scene();
    room.background = new THREE.Color("#7FB4BC").multiplyScalar(0.62);
    const panel = (
      w: number,
      h: number,
      position: [number, number, number],
      power: number,
      color = "#FFFFFF",
    ) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(color).multiplyScalar(power),
          side: THREE.DoubleSide,
        }),
      );
      mesh.position.set(...position);
      mesh.lookAt(0, 0, 0);
      room.add(mesh);
    };
    panel(3, 9, [-7, 2.5, 4], 7);
    panel(1.2, 9, [7.5, 2, 2.5], 6, "#FFF3DC");
    panel(8, 5, [0, 8, 1], 3.6);
    panel(7, 3, [0, 3, -8], 2.2, "#D8F6F8");
    return new THREE.PMREMGenerator(gl).fromScene(room, 0.02).texture;
  }, [gl]);
  return <primitive attach="environment" object={texture} />;
};

const lathe = (draw: (p: THREE.Path) => void) => {
  const path = new THREE.Path();
  draw(path);
  return new THREE.LatheGeometry(path.getPoints(14), 128);
};

const makeBody = () =>
  lathe((p) => {
    p.moveTo(0, 0);
    p.lineTo(1.24, 0);
    p.quadraticCurveTo(1.42, 0, 1.42, 0.18);
    p.lineTo(1.42, 1.26);
    p.quadraticCurveTo(1.42, 1.42, 1.29, 1.42);
    p.quadraticCurveTo(1.18, 1.42, 1.17, 1.32);
    p.lineTo(1.17, 1.1);
  });

const makeLid = () =>
  lathe((p) => {
    p.moveTo(1.3, 0);
    p.lineTo(1.41, 0);
    p.quadraticCurveTo(1.45, 0, 1.45, 0.05);
    p.lineTo(1.45, 0.4);
    p.quadraticCurveTo(1.45, 0.58, 1.27, 0.58);
    p.lineTo(0, 0.6);
  });

/** 주걱으로 돌려 담은 크림: 나선 홈과 가운데 뾰족한 봉우리 */
const makeCream = () => {
  const rings = 90;
  const segs = 180;
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rings; i++) {
    const r = i / rings;
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      const envelope = Math.min(1, r * 4) * Math.min(1, (1 - r) * 5);
      const wave = Math.sin(a - r * 15);
      const h =
        0.1 * (1 - r * r) +
        0.052 * envelope * (wave + 0.25 * Math.sin(2 * (a - r * 15))) +
        0.17 * Math.exp(-((r / 0.13) ** 2));
      const lean = 0.05 * Math.exp(-((r / 0.09) ** 2));
      pos.push(Math.cos(a) * r * 1.18 + lean, h, Math.sin(a) * r * 1.18);
    }
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < segs; j++) {
      const a = i * (segs + 1) + j;
      const b = a + segs + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
};

const makeLeaf = () => {
  const L = 24;
  const V = 10;
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const edge = new THREE.Color("#2E8B57");
  const rib = new THREE.Color("#A9DB8A");
  for (let i = 0; i <= L; i++) {
    const u = i / L;
    const w = 0.33 * Math.sin(Math.PI * u ** 0.75) ** 0.9;
    for (let j = 0; j <= V; j++) {
      const v = (j / V) * 2 - 1;
      pos.push(v * w, u * 1.9, 0.55 * u * u + 0.13 * v * v * w * 3);
      const c = edge
        .clone()
        .lerp(rib, Math.exp(-((v / 0.13) ** 2)) * 0.9 + 0.12 * (1 - u));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < L; i++)
    for (let j = 0; j < V; j++) {
      const a = i * (V + 1) + j;
      const b = a + V + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
};

export const makeLabel = (name: string, color = TEAL) => {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 640;
  const c = canvas.getContext("2d");
  if (c) {
    c.fillStyle = color;
    c.textAlign = "center";
    c.textBaseline = "middle";
    let size = 230;
    do {
      size -= 6;
      c.font = `800 ${size}px "Noto Sans KR"`;
    } while (c.measureText(name).width > 1640);
    c.fillText(name, 1024, 300);
    c.fillRect(1024 - 90, 470, 180, 12);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

export const makeParts = () => ({
  body: makeBody(),
  lid: makeLid(),
  cream: makeCream(),
  leaf: makeLeaf(),
});

/** 물결이 퍼지기 시작하는 시각과 세기 */
const RIPPLES = [
  [0.1, 0.5],
  [1.5, 0.45],
  [T.splash, 1],
  [T.discount, 1.2],
  [T.close, 0.9],
] as const;

const waterHeight = (r: number, t: number) =>
  RIPPLES.reduce((h, [t0, power]) => {
    const age = t - t0;
    if (age <= 0 || age > 3) {
      return h;
    }
    const d = r - 1.3 - age * 2.1;
    return (
      h +
      0.075 *
        power *
        Math.exp(-((d / 0.62) ** 2)) *
        Math.cos(d * 9) *
        Math.exp(-age / 1.1)
    );
  }, 0);

const SIZE = 6.2;

const Water: React.FC<{ time: number }> = ({ time }) => {
  const geometry = useMemo(() => {
    const rings = 200;
    const segs = 96;
    const pos: number[] = [];
    const nor: number[] = [];
    const col: number[] = [];
    const index: number[] = [];
    const light = new THREE.Color("#8FD0D6");
    const dark = new THREE.Color("#0A4450");
    const wave = 1.2 + ramp(time, T.discount - 0.1, 0.6, glide) * 7;
    for (let i = 0; i <= rings; i++) {
      const r = (i / rings) * SIZE;
      const h = waterHeight(r, time);
      const slope = (waterHeight(r + 0.01, time) - h) / 0.01;
      const mix =
        time < T.discount - 0.1
          ? 0
          : 1 - THREE.MathUtils.smoothstep(r, wave - 0.5, wave);
      const shade = 1 - 0.5 * Math.exp(-(((r - 1.15) / 0.42) ** 2));
      const c = light.clone().lerp(dark, mix).multiplyScalar(shade);
      const alpha = 0.78 * (1 - THREE.MathUtils.smoothstep(r, 2.2, SIZE));
      for (let j = 0; j <= segs; j++) {
        const a = (j / segs) * Math.PI * 2;
        const n = new THREE.Vector3(
          -slope * Math.cos(a),
          1,
          -slope * Math.sin(a),
        ).normalize();
        pos.push(Math.cos(a) * r, h, Math.sin(a) * r);
        nor.push(n.x, n.y, n.z);
        col.push(c.r, c.g, c.b, alpha);
      }
    }
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < segs; j++) {
        const a = i * (segs + 1) + j;
        const b = a + segs + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
    g.setIndex(index);
    return g;
  }, [time]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} renderOrder={1}>
      <meshPhysicalMaterial
        vertexColors
        transparent
        depthWrite={false}
        roughness={0.12}
        metalness={0}
        envMapIntensity={0.75 - 0.66 * ramp(time, T.discount, 0.6, glide)}
      />
    </mesh>
  );
};

/** 한 시간에 한 방울씩, 24방울이 용기를 한 바퀴 두른다 */
const Drops: React.FC<{ time: number }> = ({ time }) => (
  <>
    {Array.from({ length: 24 }, (_, i) => {
      const grow = ramp(time, T.points[0] + i * 0.055, 0.35, land);
      const fall = Math.max(0, time - T.drip - (i % 3) * 0.03);
      const y = 0.34 + Math.sin(time * 1.6 + i) * 0.04 - 6 * fall * fall;
      if (grow <= 0 || y < 0) {
        return null;
      }
      const a = -(i / 24) * Math.PI * 2 + Math.PI / 2 - (time - 3) * 0.12;
      return (
        <mesh
          key={i}
          position={[Math.cos(a) * 2.02, y, Math.sin(a) * 2.02]}
          scale={[grow * 0.105, grow * (0.105 + fall * 0.12), grow * 0.105]}
        >
          <sphereGeometry args={[1, 32, 24]} />
          <meshPhysicalMaterial
            color="#4FC3D9"
            roughness={0.03}
            clearcoat={1}
            envMapIntensity={1.5}
          />
        </mesh>
      );
    })}
  </>
);

const LEAVES = [
  [-1.42, 0.8, 0.62],
  [1.42, 0.8, 0.62],
  [-1.08, 0.62, 0.88],
  [1.08, 0.62, 0.88],
  [-0.72, 0.5, 1.18],
  [0.72, 0.5, 1.18],
  [-0.26, 0.3, 1.28],
  [0.3, 0.34, 1.22],
] as const;

export const Leaves: React.FC<{
  time: number;
  geometry: THREE.BufferGeometry;
}> = ({ time, geometry }) => (
  <>
    {LEAVES.map(([angle, tilt, size], i) => {
      const s =
        size *
        ramp(time, T.leaves + i * 0.07, 0.75, land) *
        (1 - ramp(time, T.discount - 0.15 + i * 0.02, 0.35, glide));
      if (s <= 0.001) {
        return null;
      }
      const sway = Math.sin(time * 1.7 + i * 1.3) * 0.035;
      return (
        // 용기 뒤쪽 가장자리에서 바깥으로 기울어 자란다
        <group key={i} rotation={[0, Math.PI - angle, 0]}>
          <group
            position={[0, 0.02, 1.3]}
            rotation={[tilt + sway, 0, 0]}
            scale={s}
          >
            <mesh geometry={geometry}>
              <meshPhysicalMaterial
                vertexColors
                side={THREE.DoubleSide}
                roughness={0.42}
                clearcoat={0.35}
                clearcoatRoughness={0.35}
              />
            </mesh>
          </group>
        </group>
      );
    })}
  </>
);

export const Product: React.FC<{
  time: number;
  parts: {
    body: THREE.BufferGeometry;
    lid: THREE.BufferGeometry;
    cream: THREE.BufferGeometry;
    leaf: THREE.BufferGeometry;
  };
  label: THREE.Texture;
  color?: string;
  /** 놀이에서 직접 움직일 때 쓰는 값. 비우면 영상 시간에 따라 움직인다 */
  yaw?: number;
  open?: number;
  /** 물방울과 잎 없이 용기만 그린다 */
  bare?: boolean;
  onLid?: () => void;
}> = ({ time, parts, label, color = TEAL, yaw: turn, open, bare, onLid }) => {
  const up =
    open ??
    (time < 8
      ? ramp(time, T.open, 0.9, glide)
      : 1 - ramp(time, T.close - 0.55, 0.55, glide));
  const yaw =
    turn ?? -0.85 * (1 - ramp(time, 0, 1.8)) + Math.sin(time * 0.8) * 0.09;
  return (
    <>
      <group rotation={[0, yaw, 0]}>
        <mesh geometry={parts.body}>
          <meshPhysicalMaterial
            color="#F4F7F5"
            roughness={0.3}
            clearcoat={1}
            clearcoatRoughness={0.06}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.7, 0]}>
          <cylinderGeometry
            args={[1.424, 1.424, 0.7, 64, 1, true, -0.78, 1.56]}
          />
          <meshPhysicalMaterial
            map={label}
            transparent
            roughness={0.5}
            envMapIntensity={0.6}
          />
        </mesh>
        <mesh geometry={parts.cream} position={[0, 1.26, 0]}>
          <meshPhysicalMaterial
            color="#FFFDF6"
            roughness={0.36}
            clearcoat={0.4}
            clearcoatRoughness={0.3}
            envMapIntensity={0.85}
            side={THREE.DoubleSide}
          />
        </mesh>
        {up < 1 ? (
          <group
            position={[0.5 * up, 1.43 + up * 4.4, 0]}
            rotation={[0.35 * up, up * 1.4, -0.3 * up]}
            onClick={onLid}
          >
            <mesh geometry={parts.lid}>
              <meshPhysicalMaterial
                color={color}
                roughness={0.24}
                metalness={0.35}
                clearcoat={1}
                clearcoatRoughness={0.05}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        ) : null}
      </group>
      {bare ? null : (
        <>
          <Drops time={time} />
          <Leaves time={time} geometry={parts.leaf} />
        </>
      )}
    </>
  );
};

// 망원 렌즈처럼 좁은 화각이라 화면 가장자리에서도 용기가 기울어 보이지 않는다
const FOV = 12;
const DISTANCE = 24.2;

/** 용기의 화면 위치와 크기, 내려다보는 각도 */
const shot = (t: number) => {
  const at = [0, 2.7, 3.7, 7.7, 8.7, 12, 12.8, 15];
  return {
    x: keys(t, at, [2.05, 2.05, 2.3, 2.4, 3.05, 3.05, 2.35, 2.35]),
    y: keys(t, at, [-1.15, -1.1, -0.75, -0.75, -0.7, -0.7, -1.05, -1.05]),
    scale: keys(t, at, [1.06, 1.14, 0.98, 1.0, 0.84, 0.87, 1.08, 1.13]),
    pitch: keys(t, at, [0.14, 0.17, 0.5, 0.56, 0.42, 0.42, 0.2, 0.17]),
  };
};

/** 배경 원이 퍼져 나가는 중심. 용기 바닥의 화면 좌표(0~1) */
export const jarOnScreen = (t: number) => {
  const { x, y } = shot(t);
  const half = DISTANCE * Math.tan((FOV * Math.PI) / 360);
  return {
    x: 0.5 + x / (half * 2 * (16 / 9)),
    y: 0.5 - (y + 0.3) / (half * 2),
  };
};

/** 실제 상품이 아니라 코드로 모델링한 크림 용기 */
export const CreamJar: React.FC<{
  time: number;
  name: string;
  color?: string;
}> = ({ time, name, color }) => {
  const { width, height } = useVideoConfig();
  const parts = useMemo(makeParts, []);
  const label = useMemo(() => makeLabel(name, color), [name, color]);
  const { x, y, scale, pitch } = shot(time);
  return (
    <ThreeCanvas
      width={width}
      height={height}
      gl={{ antialias: true, alpha: true }}
      dpr={1.5}
      camera={{ fov: FOV, position: [0, 0, DISTANCE] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
      }}
    >
      <Softboxes />
      <directionalLight position={[-4, 6, 5]} intensity={0.9} />
      <group position={[x, y, 0]} rotation={[pitch, 0, 0]} scale={scale}>
        <Product time={time} parts={parts} label={label} color={color} />
        {/* 수면에 비친 모습 */}
        <group scale={[1, -1, 1]}>
          <Product time={time} parts={parts} label={label} color={color} />
        </group>
        <Water time={time} />
      </group>
    </ThreeCanvas>
  );
};

export const PROMO_DEEP = DEEP;
