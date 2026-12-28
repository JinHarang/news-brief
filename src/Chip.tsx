import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { interpolate, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const RED = "#E0423A";

/** 금속 표면에 비칠 스튜디오 조명 (three.js 내장, MIT) */
export const Studio: React.FC = () => {
  const gl = useThree((s) => s.gl);
  const texture = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    return pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  }, [gl]);
  return <primitive attach="environment" object={texture} />;
};

const Box: React.FC<{
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  metalness?: number;
  roughness?: number;
  glow?: number;
}> = ({
  position,
  size,
  color,
  metalness = 0.4,
  roughness = 0.5,
  glow = 0,
}) => (
  <mesh position={position}>
    <boxGeometry args={size} />
    <meshStandardMaterial
      color={color}
      metalness={metalness}
      roughness={roughness}
      emissive={color}
      emissiveIntensity={glow}
    />
  </mesh>
);

/** 칩 위에 새긴 "AI" 글자. 폰트 파일 없이 도형으로 만든다 */
const makeLetters = () => {
  const a = new THREE.Shape([
    new THREE.Vector2(-0.95, -0.55),
    new THREE.Vector2(-0.67, -0.55),
    new THREE.Vector2(-0.57, -0.27),
    new THREE.Vector2(-0.13, -0.27),
    new THREE.Vector2(-0.03, -0.55),
    new THREE.Vector2(0.25, -0.55),
    new THREE.Vector2(-0.19, 0.55),
    new THREE.Vector2(-0.51, 0.55),
  ]);
  a.holes.push(
    new THREE.Path([
      new THREE.Vector2(-0.49, -0.04),
      new THREE.Vector2(-0.21, -0.04),
      new THREE.Vector2(-0.35, 0.33),
    ]),
  );
  const i = new THREE.Shape([
    new THREE.Vector2(0.46, -0.55),
    new THREE.Vector2(0.73, -0.55),
    new THREE.Vector2(0.73, 0.55),
    new THREE.Vector2(0.46, 0.55),
  ]);
  return new THREE.ExtrudeGeometry([a, i], {
    depth: 0.03,
    bevelEnabled: false,
  });
};

const PADS = Array.from({ length: 17 }, (_, i) => -2.08 + i * 0.26);
const LANES = [-0.95, -0.57, -0.19, 0.19, 0.57, 0.95];
const STACKS = [-0.98, 0, 0.98];

export const ChipModel: React.FC<{
  time: number;
  /** 놀이에서 직접 돌리는 각도. 비우면 시간에 따라 돈다 */
  turn?: number;
  /** 적층 메모리 6개의 불빛 세기(0~1) */
  lit?: readonly number[];
  onStack?: (index: number) => void;
}> = ({ time, turn, lit, onStack }) => {
  const letters = useMemo(makeLetters, []);
  return (
    <group
      rotation={[0, turn ?? -0.62 + time * 0.045, 0]}
      position={[0, Math.sin(time * 0.9) * 0.05, 0]}
    >
      {/* 기판과 가장자리 접점 */}
      <Box
        position={[0, 0, 0]}
        size={[4.8, 0.16, 4.8]}
        color="#122650"
        metalness={0.35}
        roughness={0.42}
      />
      {PADS.flatMap((p) =>
        [-2.24, 2.24].flatMap((e) => [
          <Box
            key={`x${p}${e}`}
            position={[p, 0.09, e]}
            size={[0.14, 0.03, 0.2]}
            color="#D9A860"
            metalness={1}
            roughness={0.28}
          />,
          <Box
            key={`z${p}${e}`}
            position={[e, 0.09, p]}
            size={[0.2, 0.03, 0.14]}
            color="#D9A860"
            metalness={1}
            roughness={0.28}
          />,
        ]),
      )}
      {/* 인터포저 */}
      <Box
        position={[0, 0.12, 0]}
        size={[4, 0.1, 3.3]}
        color="#0C1830"
        metalness={0.7}
        roughness={0.3}
      />
      {/* 연산 다이 */}
      <Box
        position={[0, 0.28, 0]}
        size={[2.1, 0.24, 2.9]}
        color="#8FA2C4"
        metalness={1}
        roughness={0.2}
      />
      <Box
        position={[0, 0.405, 0]}
        size={[1.94, 0.014, 2.74]}
        color="#101D36"
        metalness={0.9}
        roughness={0.26}
      />
      <mesh
        geometry={letters}
        position={[0.11, 0.41, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <meshBasicMaterial color={RED} toneMapped={false} />
      </mesh>
      {/* 적층 메모리와 신호 */}
      {[-1, 1].map((side, s) => (
        <group key={side}>
          {STACKS.map((z, k) => (
            <group
              key={z}
              position={[side * 1.6, 0.17, z]}
              onPointerDown={
                onStack
                  ? (e) => {
                      e.stopPropagation();
                      onStack(s * 3 + k);
                    }
                  : undefined
              }
            >
              {[0, 1, 2, 3].map((l) => (
                <Box
                  key={l}
                  position={[0, 0.035 + l * 0.062, 0]}
                  size={[0.6, 0.046, 0.8]}
                  color={
                    (lit?.[s * 3 + k] ?? 0) > 0.02
                      ? "#FFC928"
                      : l === 3
                        ? "#5C7199"
                        : "#2A3C60"
                  }
                  metalness={0.95}
                  roughness={0.26}
                  glow={(lit?.[s * 3 + k] ?? 0) * 1.6}
                />
              ))}
            </group>
          ))}
          {LANES.map((z, i) => {
            const p = (time * 0.75 + i * 0.37) % 1;
            return (
              <Box
                key={z}
                position={[
                  side * interpolate(p, [0, 1], [1.34, 1.02]),
                  0.182,
                  z * 1.2,
                ]}
                size={[0.12, 0.022, 0.05]}
                color={RED}
                glow={2.4 * Math.sin(p * Math.PI)}
              />
            );
          })}
        </group>
      ))}
    </group>
  );
};

/** 어떤 회사의 제품도 아닌, 코드로 직접 모델링한 가상의 AI 반도체 */
export const Chip: React.FC<{
  /** 영상 전체 기준 시간(초). 장면이 바뀌어도 회전이 이어진다 */
  time: number;
}> = ({ time }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      gl={{ antialias: true, alpha: true }}
      dpr={1.5}
      camera={{ fov: 37.5, position: [0, 8.6, 9.4] }}
      onCreated={({ camera, scene }) => {
        scene.environmentIntensity = 0.42;
        camera.lookAt(0, 0, 0);
        // 칩이 화면 오른쪽에 오도록 시점을 옮긴다
        (camera as THREE.PerspectiveCamera).setViewOffset(
          width,
          height,
          -width * 0.262,
          -height * 0.02,
          width,
          height,
        );
      }}
    >
      <Studio />
      <ambientLight intensity={0.25} />
      <directionalLight position={[-4, 7, 3]} intensity={1.3} color="#DCE7FF" />
      <pointLight position={[4, 2.5, -3]} intensity={38} color={RED} />
      <ChipModel time={time} />
    </ThreeCanvas>
  );
};
