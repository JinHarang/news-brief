// OpenStreetMap 데이터로 public/map.png(3840×2160)를 그린다.
// 실행: npx remotion still scripts/map/map-image.tsx Map public/map.png --image-format=png
// 3D 지도(MapStory)의 바닥은 색이 옅고 역 이름을 뺀 MapGround로 그린다.
// 실행: npx remotion still scripts/map/map-image.tsx MapGround public/map-ground.png --image-format=png
//       npx remotion still scripts/map/map-image.tsx MapGround web/public/map-ground.webp --image-format=webp
// 지도 데이터 © OpenStreetMap contributors (ODbL). 영상에 출처를 꼭 표시한다.
import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, Still, registerRoot, staticFile } from "remotion";
import raw from "./map-data.json";

loadFont({
  family: "Noto Sans KR",
  url: staticFile("fonts/NotoSansKR-VF.ttf"),
  weight: "100 900",
});

const data = raw as unknown as {
  water: string;
  park: string;
  wood: string;
  building: string;
  roads: Record<string, string>;
  names: [string, number, number, number, number][];
  stations: [string, number, number][];
};

const FLAT = {
  land: "#F1EEE6",
  park: "#CFE5BF",
  wood: "#BEDAAE",
  water: "#9FD0EA",
  shore: "#86BEDC",
  fast: "#FBE3A6",
  fastEdge: "#DDBB6A",
  bridge: "#FFF3CF",
  bridgeEdge: "#B9A878",
};
/** 3D 건물과 어울리게 옅게 한 색 */
const GROUND: typeof FLAT = {
  land: "#F3F0E9",
  park: "#CDE6C6",
  wood: "#BBDCB4",
  water: "#A6D3EA",
  shore: "#8FC4DF",
  fast: "#FFE9BC",
  fastEdge: "#E8CD93",
  bridge: "#FFF1D0",
  bridgeEdge: "#D9C08A",
};
/** 도로 종류별 굵기: 테두리, 안쪽, 색 */
const roads = (c: typeof FLAT) =>
  [
    ["minor", 9, 6, "#FFFFFF", "#DDD8CC"],
    ["mid", 16, 12, "#FFFFFF", "#D3CDBF"],
    ["link", 13, 9, "#FFFFFF", "#D3CDBF"],
    ["main", 30, 24, "#FFFFFF", "#CBC4B4"],
    ["fast", 36, 28, c.fast, c.fastEdge],
  ] as const;

/** 겹치거나 잘리는 자리에 있는 이름은 빼거나 옮긴다 */
const SKIP = ["서빙고로", "선릉로", "이수고가차도", "도곡로", "동작대로"];
/** 영상에서 핀이 서는 역은 이름을 옆으로 비켜 쓴다 */
const BESIDE: Record<
  string,
  { x: number; y: number; textAnchor: "start" | "end" }
> = {
  고속터미널: { x: -34, y: 12, textAnchor: "end" },
  강남: { x: 34, y: 12, textAnchor: "start" },
};
const upright = (deg: number) =>
  deg > 90 ? deg - 180 : deg < -90 ? deg + 180 : deg;

const Map: React.FC<{ ground: boolean }> = ({ ground }) => {
  const c = ground ? GROUND : FLAT;
  const ROADS = roads(c);
  return (
    <AbsoluteFill style={{ backgroundColor: c.land }}>
      <svg
        viewBox="0 0 3840 2160"
        width={3840}
        height={2160}
        fontFamily="Noto Sans KR"
      >
        <path d={data.park} fill={c.park} fillRule="evenodd" />
        <path d={data.wood} fill={c.wood} fillRule="evenodd" />
        <path
          d={data.water}
          fill={c.water}
          stroke={c.shore}
          strokeWidth={4}
          fillRule="evenodd"
        />
        {ROADS.map(([k, w, , , edge]) => (
          <path
            key={k}
            d={data.roads[k]}
            fill="none"
            stroke={edge}
            strokeWidth={w}
            strokeLinejoin="round"
          />
        ))}
        {ROADS.map(([k, , w, color]) => (
          <path
            key={k}
            d={data.roads[k]}
            fill="none"
            stroke={color}
            strokeWidth={w}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        <path d={data.building} fill="#CFC8BA" transform="translate(4 6)" />
        <path
          d={data.building}
          fill="#E6E0D4"
          stroke="#D4CCBD"
          strokeWidth={1.5}
        />
        <path
          d={data.roads.bridge}
          fill="none"
          stroke={c.bridgeEdge}
          strokeWidth={38}
          strokeLinejoin="round"
        />
        <path
          d={data.roads.bridge}
          fill="none"
          stroke={c.bridge}
          strokeWidth={28}
          strokeLinejoin="round"
        />
        <g textAnchor="middle" paintOrder="stroke" strokeLinejoin="round">
          {data.names
            .filter(([name]) => !SKIP.includes(name))
            .map(([name, x, y, deg]) => (
              <text
                key={name}
                transform={`translate(${x} ${y}) rotate(${upright(deg)})`}
                dy="0.35em"
                fontSize={38}
                fontWeight={600}
                fill="#6D665A"
                stroke="#FFFFFF"
                strokeWidth={9}
              >
                {name}
              </text>
            ))}
          {data.stations
            .filter(([, x, y]) => x > 150 && x < 3690 && y > 80 && y < 2060)
            .map(([name, x, y]) => (
              <g key={name} transform={`translate(${x} ${y})`}>
                <circle
                  r={15}
                  fill="#FFFFFF"
                  stroke="#4A5568"
                  strokeWidth={8}
                />
                {/* 다른 역 이름은 영상에서 건물 위에 띄운다 (src/map-stations.json) */}
                {ground && name !== "고속터미널" ? null : (
                  <text
                    {...(BESIDE[name] ?? { y: 58 })}
                    fontSize={36}
                    fontWeight={700}
                    fill="#3D4657"
                    stroke="#FFFFFF"
                    strokeWidth={9}
                  >
                    {name.replace(/\(.*\)/, "")}역
                  </text>
                )}
              </g>
            ))}
          <text
            transform="translate(1530 330) rotate(-32)"
            fontSize={104}
            fontWeight={700}
            letterSpacing="0.5em"
            fill="#4C93BC"
          >
            한강
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

registerRoot(() => (
  <>
    <Still
      id="Map"
      component={Map}
      width={3840}
      height={2160}
      defaultProps={{ ground: false }}
    />
    <Still
      id="MapGround"
      component={Map}
      width={3840}
      height={2160}
      defaultProps={{ ground: true }}
    />
  </>
));
