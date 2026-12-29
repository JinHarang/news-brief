import { useLoader } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { useMemo } from "react";
import {
  AbsoluteFill,
  Easing,
  getRemotionEnvironment,
  staticFile,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";
import raw from "./map-buildings.json";
import heights from "./map-heights.json";
import { T, glide, ramp, walked, type Path, type Point } from "./map-camera";

/** 지도 가로 3840px = 38.4칸 */
const W = 38.4;
const H = 21.6;
const FOV = 30;
/** 1칸 = 지도 100px = 약 151.6m */
const METERS = 151.6;
/** 멀리서도 높낮이가 보이도록 실제 높이를 똑같은 비율로 키운다 */
const TALLER = 1.5;
export const SKY = "#DCEBF3";

type Size = { width: number; height: number };
type Vec = [number, number, number];

/** 지도 원본 px → 3D 좌표 */
export const toWorld = ([x, y]: Point, size: Size, up = 0): Vec => [
  (x / size.width - 0.5) * W,
  up,
  (y / size.height - 0.5) * H,
];

const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/** 모형 전체를 보다가 길 가까이 내려가 따라가고, 다시 올라오는 카메라 */
export const cameraAt = (t: number, path: Path, stop: number, size: Size) => {
  const near = ramp(t, T.zoom, 2.3, glide) * (1 - ramp(t, T.back, 1.6, glide));
  const [fx, , fz] = toWorld(path.smooth(walked(t, stop)), size);
  const drift = Math.sin((t - 9) * 0.17);
  // 위에서 내려다본 각도와 도는 각도
  const pitch = mix(0.6, 0.93, near);
  const yaw = mix(drift * 0.14, 0.1 + drift * 0.24, near);
  // 멀고 가까움은 비율로 이어야 속도가 고르게 느껴진다
  const distance = Math.exp(mix(Math.log(49), Math.log(11.5), near));
  const x = mix(0, fx, near);
  const z = mix(0.6, fz - 0.4, near);
  const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.5, 160);
  camera.position.set(
    x + distance * Math.sin(pitch) * Math.sin(yaw),
    distance * Math.cos(pitch),
    z + distance * Math.sin(pitch) * Math.cos(yaw),
  );
  camera.lookAt(x, 0, z);
  camera.updateMatrixWorld();
  const project = (v: Vec): Point => {
    const p = new THREE.Vector3(...v).project(camera);
    return [(p.x + 1) * 960, (1 - p.y) * 540];
  };
  return { camera, near, distance, project };
};
export type MapCamera = ReturnType<typeof cameraAt>;

/** 건물 윤곽을 세워 하나의 도형으로 합친다. 실제 높이를 모르는 건물만 넓이로 정한다 */
const makeCity = () => {
  const pos: number[] = [];
  const normal: number[] = [];
  const color: number[] = [];
  const center: number[] = [];
  const roof = new THREE.Color();
  const wall = new THREE.Color();
  (raw as number[][]).forEach((flat, n) => {
    let pts: THREE.Vector2[] = [];
    for (let i = 0; i < flat.length; i += 2)
      pts.push(
        new THREE.Vector2(flat[i] / 100 - W / 2, flat[i + 1] / 100 - H / 2),
      );
    const area = THREE.ShapeUtils.area(pts);
    if (area < 0) pts = pts.reverse();
    const seed = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
    const known = heights[n] ?? 0;
    const h =
      known > 0
        ? (known / METERS) * TALLER
        : (0.09 + Math.min(0.5, Math.sqrt(Math.abs(area)) * 0.62)) *
          (0.65 + seed * 0.8);
    // 낮은 건물은 따뜻한 흰색, 높은 건물일수록 강물 쪽 푸른 회색
    roof
      .set("#FFFCF5")
      .lerp(new THREE.Color("#F3E9D8"), seed * 0.7)
      .lerp(
        new THREE.Color("#D3E2EE"),
        Math.min(1, Math.max(0, h - 0.15) / 0.6),
      );
    wall.copy(roof).multiplyScalar(0.93);
    const [cx, cz] = [pts[0].x, pts[0].y];
    const add = (x: number, y: number, z: number, nm: Vec, c: THREE.Color) => {
      pos.push(x, y, z);
      normal.push(...nm);
      const k = y > 0 ? 1 : 0.82; // 바닥에 닿는 쪽은 어둡게
      color.push(c.r * k, c.g * k, c.b * k);
      center.push(cx, cz);
    };
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, []))
      for (const i of [a, c, b]) add(pts[i].x, h, pts[i].y, [0, 1, 0], roof);
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      const len = a.distanceTo(b) || 1;
      const nm: Vec = [(b.y - a.y) / len, 0, -(b.x - a.x) / len];
      const quad: [THREE.Vector2, number][] = [
        [a, 0],
        [a, h],
        [b, h],
        [a, 0],
        [b, h],
        [b, 0],
      ];
      quad.forEach(([p, y]) => add(p.x, y, p.y, nm, wall));
    });
  });
  const g = new THREE.BufferGeometry();
  const set = (name: string, v: number[], size: number) =>
    g.setAttribute(name, new THREE.Float32BufferAttribute(v, size));
  set("position", pos, 3);
  set("normal", normal, 3);
  set("color", color, 3);
  set("center", center, 2);
  return g;
};

/** 출발지에서 물결처럼 번지며 건물이 솟는다 */
const rising = <M extends THREE.Material>(
  material: M,
  uniforms: Record<string, THREE.IUniform>,
) => {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader =
      "attribute vec2 center; uniform float uRise; uniform vec2 uFrom;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float k = clamp(uRise * 2.0 - distance(center, uFrom) / 34.0, 0.0, 1.0);
        transformed.y *= 0.02 + 0.98 * (1.0 - pow(1.0 - k, 3.0));`,
      );
  };
  return material;
};

const City: React.FC<{ rise: number; from: Vec }> = ({ rise, from }) => {
  const [x, , z] = from;
  const city = useMemo(() => {
    const uniforms = {
      uRise: { value: 0 },
      uFrom: { value: new THREE.Vector2(x, z) },
    };
    const mesh = new THREE.Mesh(
      makeCity(),
      rising(
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.85,
          side: THREE.DoubleSide,
        }),
        uniforms,
      ),
    );
    mesh.customDepthMaterial = rising(
      new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }),
      uniforms,
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return { mesh, uniforms };
  }, [x, z]);
  city.uniforms.uRise.value = rise;
  return <primitive object={city.mesh} />;
};

/** 지도 그림을 깐 바닥. 강물에만 잔물결이 반짝인다 */
const Ground: React.FC<{ map: string; t: number }> = ({ map, t }) => {
  const texture = useLoader(THREE.TextureLoader, staticFile(map));
  const ground = useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 16;
    texture.needsUpdate = true;
    const uTime = { value: 0 };
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.95,
    });
    material.onBeforeCompile = (s) => {
      s.uniforms.uTime = uTime;
      s.fragmentShader =
        "uniform float uTime;\n" +
        s.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          float water = smoothstep(0.2, 0.4, diffuseColor.b - diffuseColor.r);
          vec2 q = vMapUv * vec2(384.0, 216.0);
          float wave = sin(q.x * 1.3 + q.y * 2.1 + uTime * 1.6 + 1.6 * sin(q.y * 0.9 - uTime))
            * sin(q.y * 2.9 - q.x * 0.7 - uTime * 1.3 + 1.4 * sin(q.x * 0.6 + uTime * 0.7));
          float patch_ = 0.5 + 0.5 * sin(q.x * 0.21 + uTime * 0.3) * sin(q.y * 0.33 - q.x * 0.12 - uTime * 0.2);
          float calm = 1.0 - smoothstep(0.02, 0.1, fwidth(q.y));
          diffuseColor.rgb += water * (0.03 * wave + 0.22 * patch_ * smoothstep(0.86, 1.0, wave)) * calm;`,
        );
    };
    return { material, uTime };
  }, [texture]);
  ground.uTime.value = t;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[W, H]} />
      <primitive attach="material" object={ground.material} />
    </mesh>
  );
};

/**
 * 길 위의 파란 띠와 그 위를 달리는 빛.
 * 양 끝이 투명한 두 색 빛줄기가 경로를 따라 흐르는 방식은
 * Magic UI의 Animated Beam(MIT, © Magic UI)을 참고해 3D 셰이더로 새로 썼다.
 */
const Route: React.FC<{
  path: Path;
  size: Size;
  p: number;
  t: number;
  width: number;
  /** 건물에 가린 길이 비치는 정도 */
  ghost: number;
}> = ({ path, size, p, t, width, ghost }) => {
  const route = useMemo(() => {
    const n = 1400;
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      // 모퉁이를 살짝 둥글려 띠가 꺾이며 찢어지지 않게 한다
      let x = 0;
      let z = 0;
      const r = Math.min(4, i, n - i);
      for (let k = -r; k <= r; k++) {
        const w = toWorld(path.point((i + k) / n), size);
        x += w[0] / (2 * r + 1);
        z += w[2] / (2 * r + 1);
      }
      return new THREE.Vector2(x, z);
    });
    const pos: number[] = [];
    const side: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    pts.forEach((q, i) => {
      const d = pts[Math.min(n, i + 3)].clone().sub(pts[Math.max(0, i - 3)]);
      d.normalize();
      for (const s of [-1, 1]) {
        pos.push(q.x, 0.05, q.y);
        side.push(-d.y * s, d.x * s);
        uv.push(i / n, s);
      }
      if (i < n)
        index.push(
          i * 2,
          i * 2 + 1,
          i * 2 + 2,
          i * 2 + 2,
          i * 2 + 1,
          i * 2 + 3,
        );
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("side", new THREE.Float32BufferAttribute(side, 2));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    const uniforms = {
      uP: { value: 0 },
      uTime: { value: 0 },
      uWidth: { value: 0.1 },
    };
    const make = (alpha: THREE.IUniform, depthTest: boolean) => {
      const mesh = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          uniforms: { ...uniforms, uAlpha: alpha },
          transparent: true,
          depthTest,
          depthWrite: false,
          side: THREE.DoubleSide,
          vertexShader: `attribute vec2 side; uniform float uWidth; varying vec2 v;
            void main() {
              v = uv;
              vec3 q = position + vec3(side.x, 0.0, side.y) * uWidth;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
            }`,
          fragmentShader: `uniform float uP, uTime, uAlpha; varying vec2 v;
            void main() {
              if (v.x > uP) discard;
              float e = abs(v.y);
              vec3 blue = vec3(0.184, 0.357, 1.0);
              float s = fract(v.x * 5.0 - uTime * 0.75);
              float beam = smoothstep(0.35, 0.92, s) * (1.0 - smoothstep(0.96, 1.0, s));
              vec3 light = mix(vec3(0.35, 0.8, 1.0), vec3(1.0, 0.93, 0.6), smoothstep(0.6, 0.95, s));
              vec3 c = mix(blue, light, beam * (1.0 - smoothstep(0.1, 0.62, e)));
              c = mix(c, vec3(1.0), smoothstep(0.6, 0.68, e));
              gl_FragColor = vec4(c, uAlpha * (1.0 - smoothstep(0.92, 1.0, e)));
            }`,
        }),
      );
      mesh.frustumCulled = false;
      mesh.renderOrder = depthTest ? 3 : 2;
      return mesh;
    };
    // 건물 뒤로 숨은 길은 옅게 비친다
    const uGhost = { value: 0.45 };
    return {
      solid: make({ value: 1 }, true),
      ghost: make(uGhost, false),
      uniforms,
      uGhost,
    };
  }, [path, size]);
  route.uGhost.value = ghost;
  route.uniforms.uP.value = p;
  route.uniforms.uTime.value = t;
  route.uniforms.uWidth.value = width;
  return p > 0 ? (
    <>
      <primitive object={route.ghost} />
      <primitive object={route.solid} />
    </>
  ) : null;
};

export type ScenePin = {
  from: number;
  at: Vec;
  color: string;
  /** 핀 크기. 중간 지점은 작게 세운다 */
  size: number;
};

/** 핀 머리의 높이. 멀리서도 같은 크기로 보이게 거리만큼 키운다 */
export const pinScale = (distance: number) => (distance / 11.5) ** 0.72;
export const PIN_HEAD = 0.92;
/** 얼굴이 카메라를 보도록 뒤로 눕힌 각도 */
export const PIN_LEAN = 0.5;

/** 끝이 뾰족한 납작한 핀. grow만큼 테두리를 넓힌다 */
const pinPlate = (grow: number, depth: number) => {
  const r = 0.36 + grow;
  const a = 0.62; // 둥근 머리와 곧은 옆선이 만나는 각도
  const tip = PIN_HEAD - r / Math.sin(a);
  const s = new THREE.Shape();
  s.moveTo(0, tip);
  s.lineTo(r * Math.cos(a), PIN_HEAD - r * Math.sin(a));
  s.absarc(0, PIN_HEAD, r, -a, Math.PI + a, false);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 4,
    curveSegments: 48,
  });
  g.translate(0, 0, -depth / 2);
  return g;
};

/** 건물에 파묻히지 않도록 깊이를 화면 앞쪽으로 당긴다. 핀끼리의 앞뒤는 지켜진다 */
const inFront = (material: THREE.Material | null) => {
  if (!material) return;
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      gl_Position.z = gl_Position.z * 0.05 - gl_Position.w * 0.95;`,
    );
  };
};

const Pin3D: React.FC<ScenePin & { t: number; distance: number }> = ({
  t,
  from,
  at,
  color,
  size,
  distance,
}) => {
  const [rim, plate] = useMemo(
    () => [pinPlate(0.06, 0.12), pinPlate(0, 0.2)],
    [],
  );
  if (t < from) return null;
  const drop = ramp(t, from, 0.32, Easing.in(Easing.quad));
  const age = t - from - 0.32;
  // 바닥에 닿는 순간 살짝 눌렸다가 돌아온다
  const squash = age > 0 ? 0.24 * Math.exp(-age / 0.1) * Math.cos(age * 26) : 0;
  const ring = ramp(t, from + 0.32, 0.9);
  const s = pinScale(distance) * size;
  return (
    <group position={at} scale={s}>
      <group
        position={[0, (1 - drop) * 5, 0]}
        scale={[1 + squash, 1 - squash, 1 + squash]}
        rotation={[-PIN_LEAN, (1 - ramp(t, from, 1.3)) * Math.PI * 2, 0]}
      >
        <mesh geometry={rim} castShadow renderOrder={5}>
          <meshStandardMaterial
            ref={inFront}
            color="#FFFFFF"
            roughness={0.9}
            transparent
          />
        </mesh>
        <mesh geometry={plate} renderOrder={6}>
          <meshStandardMaterial
            ref={inFront}
            color={color}
            roughness={0.75}
            transparent
          />
        </mesh>
        {/* 앞뒤로 박힌 흰 점 */}
        <mesh
          position={[0, PIN_HEAD, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          renderOrder={7}
        >
          <cylinderGeometry args={[0.15, 0.15, 0.27, 48]} />
          <meshStandardMaterial
            ref={inFront}
            color="#FFFFFF"
            roughness={0.9}
            transparent
          />
        </mesh>
      </group>
      {ring > 0 && ring < 1 ? (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.06, 0]}
          scale={0.3 + ring * 1.5}
          renderOrder={4}
        >
          <ringGeometry args={[0.86, 1, 64]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={1 - ring}
            depthTest={false}
          />
        </mesh>
      ) : null}
    </group>
  );
};

let webgl: boolean | undefined;
/** 브라우저가 3D를 그릴 수 있는지 한 번만 확인하고 바로 돌려준다 */
const hasWebGL = () => {
  if (webgl === undefined) {
    const gl = document.createElement("canvas").getContext("webgl2");
    webgl = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return webgl;
};

export const MapScene: React.FC<{
  t: number;
  map: string;
  size: Size;
  path: Path;
  p: number;
  view: MapCamera;
  start: Vec;
  pins: ScenePin[];
}> = ({ t, map, size, path, p, view, start, pins }) => {
  const { width, height } = useVideoConfig();
  const { isRendering } = getRemotionEnvironment();
  // 렌더할 때는 빈 화면이 영상에 남지 않도록 오류를 그대로 낸다
  if (!isRendering && !hasWebGL()) {
    return (
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          fontSize: 44,
          fontWeight: 700,
          textAlign: "center",
          color: "#111C36",
        }}
      >
        브라우저가 3D(WebGL)를 켜지 못했습니다.
        <br />
        브라우저를 완전히 닫았다가 다시 열어 주세요.
      </AbsoluteFill>
    );
  }
  return (
    <ThreeCanvas
      width={width}
      height={height}
      flat
      shadows
      dpr={isRendering ? 1.5 : 1}
      camera={view.camera}
      gl={{ antialias: true }}
    >
      <color attach="background" args={[SKY]} />
      <fog
        attach="fog"
        args={[SKY, view.distance * 1.15, view.distance * 2.3]}
      />
      <hemisphereLight args={["#FFFFFF", "#E3E1E4", 2.05]} />
      <directionalLight
        position={[-16, 22, 9]}
        color="#FFF4E0"
        intensity={1.6}
        castShadow
        shadow-mapSize={isRendering ? [4096, 4096] : [2048, 2048]}
        shadow-camera-left={-23}
        shadow-camera-right={23}
        shadow-camera-top={17}
        shadow-camera-bottom={-17}
        shadow-camera-far={70}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-intensity={0.42}
      />
      <Ground map={map} t={t} />
      {/* 모형 받침 */}
      <mesh position={[0, -0.62, 0]}>
        <boxGeometry args={[W, 1.2, H]} />
        <meshStandardMaterial color="#D8CDB9" roughness={0.9} />
      </mesh>
      <City rise={0.35 + 0.65 * ramp(t, 0, 2.4, Easing.linear)} from={start} />
      <Route
        path={path}
        size={size}
        p={p}
        t={t}
        width={0.011 * view.distance}
        ghost={mix(1, 0.45, view.near)}
      />
      {pins.map((pin) => (
        <Pin3D key={pin.from} {...pin} t={t} distance={view.distance} />
      ))}
    </ThreeCanvas>
  );
};
