// GIS건물통합정보(서울) ZIP에서 건물 높이만 뽑아 src/map-heights.json으로 줄인다.
// 실행: node scripts/map/make-heights.mjs [ZIP 경로]   (ZIP은 읽기만 한다)
// map-buildings.json과 순서가 같다. make-buildings.mjs를 돌렸으면 이것도 다시 돌린다.
// 값은 미터, 0은 자료에 높이도 층수도 없다는 뜻이다.
import {
  closeSync,
  createReadStream,
  openSync,
  readFileSync,
  readSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
import { createInflateRaw } from "node:zlib";

const url = (p) => new URL(p, import.meta.url);
const zip =
  process.argv[2] ?? fileURLToPath(url("../../../AL_D010_11_20261209.zip"));
/** 높이가 없으면 층수 × 이 구역의 층당 높이 중앙값 */
const FLOOR = 3.36;
const W = 3840;
const H = 2160;

const fd = openSync(zip, "r");
const read = (at, n) => {
  const b = Buffer.alloc(n);
  readSync(fd, b, 0, n, at);
  return b;
};
const size = statSync(zip).size;
const tail = read(Math.max(0, size - 65557), Math.min(size, 65557));
const end = tail.lastIndexOf(Buffer.from("PK\x05\x06", "latin1"));
const dir = read(tail.readUInt32LE(end + 16), tail.readUInt32LE(end + 12));
const entry = {};
for (let o = 0; o < dir.length; ) {
  const n = dir.readUInt16LE(o + 28);
  const name = dir.toString("latin1", o + 46, o + 46 + n);
  const at = dir.readUInt32LE(o + 42);
  const local = read(at, 30);
  const start = at + 30 + local.readUInt16LE(26) + local.readUInt16LE(28);
  entry[name.slice(-3).toLowerCase()] = {
    start,
    end: start + dir.readUInt32LE(o + 20) - 1,
  };
  o += 46 + n + dir.readUInt16LE(o + 30) + dir.readUInt16LE(o + 32);
}
closeSync(fd);
const stream = (ext) => {
  const inflate = createInflateRaw({ chunkSize: 1 << 20 });
  const file = createReadStream(zip, entry[ext]);
  file.on("error", (e) => inflate.destroy(e));
  return file.pipe(inflate);
};

// 1. 영상 구역 둘레의 건물 윤곽 (EPSG:5186, 미터)
const chunks = [];
for await (const c of stream("shp")) chunks.push(c);
const shp = Buffer.concat(chunks);
const gis = [];
for (let o = 100, i = 0; o < shp.length; i++) {
  const next = o + 8 + shp.readInt32BE(o + 4) * 2;
  if (shp.readInt32LE(o + 8) === 5) {
    const box = [12, 20, 28, 36].map((k) => shp.readDoubleLE(o + k));
    if (
      box[0] > 197500 &&
      box[2] < 204700 &&
      box[1] > 543000 &&
      box[3] < 547400
    ) {
      const parts = shp.readInt32LE(o + 44);
      const total = shp.readInt32LE(o + 48);
      const from = o + 52 + parts * 4;
      const rings = [];
      for (let k = 0; k < parts; k++) {
        const a = shp.readInt32LE(o + 52 + k * 4);
        const b = k + 1 < parts ? shp.readInt32LE(o + 56 + k * 4) : total;
        const ring = [];
        for (let q = a; q < b; q++)
          ring.push([
            shp.readDoubleLE(from + q * 16) - 200000,
            shp.readDoubleLE(from + q * 16 + 8) - 544000,
          ]);
        rings.push(ring);
      }
      gis.push({
        i,
        rings,
        box: [
          box[0] - 200000,
          box[1] - 544000,
          box[2] - 200000,
          box[3] - 544000,
        ],
      });
    }
  }
  o = next;
}

// 2. 같은 건물의 높이(A16)와 지상층수(A26)
const wanted = new Map(gis.map((g) => [g.i, g]));
let rest = Buffer.alloc(0);
let head;
let row = 0;
const number = (b) => {
  const v = Number(b.toString("latin1").trim());
  return Number.isFinite(v) ? v : 0; // 깨진 칸(****)은 없는 값으로 본다
};
for await (const c of stream("dbf")) {
  rest = rest.length ? Buffer.concat([rest, c]) : c;
  if (!head) {
    if (rest.length < 32 || rest.length < rest.readUInt16LE(8)) continue;
    head = { len: rest.readUInt16LE(10) };
    for (let o = 32, p = 1; rest[o] !== 13; o += 32) {
      const name = rest.toString("latin1", o, o + 11).split("\0")[0];
      head[name] = [p, (p += rest[o + 16])];
    }
    rest = rest.subarray(rest.readUInt16LE(8));
  }
  let o = 0;
  for (; o + head.len <= rest.length; o += head.len, row++) {
    const g = wanted.get(row);
    if (!g) continue;
    const get = (k) => number(rest.subarray(o + head[k][0], o + head[k][1]));
    const h = get("A16");
    const floors = get("A26");
    // 층당 높이가 말이 안 되면 층수를 믿는다. 층수 없는 높이는 확인할 길이 없어 60m까지만 쓴다
    const ok =
      floors > 0 ? h / floors >= 2 && h / floors <= 10 : h >= 2 && h <= 60;
    g.h = ok ? h : floors * FLOOR;
    g.kind = ok ? "높이" : floors > 0 ? "층수" : "없음";
  }
  rest = rest.subarray(o);
}

// 3. 좌표를 지도 px로 맞춘다. 대략 맞춘 값에서 시작해 크기가 비슷한 이웃 건물끼리 다시 맞춘다
const osm = JSON.parse(
  readFileSync(url("../../src/map-buildings.json"), "utf8"),
).map((f) => {
  const p = [];
  for (let i = 0; i < f.length; i += 2) p.push([f[i], f[i + 1]]);
  const xs = p.map((q) => q[0]);
  const ys = p.map((q) => q[1]);
  return {
    p,
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
  };
});
// px = a·동 + b·북 + c,  py = b·동 - a·북 + d  (북쪽이 위라 뒤집힌 닮음 변환)
let [a, b, c, d] = [0.6595, -0.001, 1279.21, 1926.22];
const toMap = ([e, n]) => [a * e + b * n + c, b * e - a * n + d];
const CELL = 40;
const key = (x, y) => Math.floor(x / CELL) * 1000 + Math.floor(y / CELL);
const mid = (q) => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2];
let error = 0;
for (const reach of [12, 10, 8, 8, 6, 6, 5, 5, 4, 4, 4, 4, 4, 4, 4, 4]) {
  const grid = new Map();
  for (const g of gis) {
    const m = mid(g.box);
    const [x, y] = toMap(m);
    const k = key(x, y);
    if (!grid.has(k)) grid.set(k, []);
    grid
      .get(k)
      .push([x, y, (g.box[2] - g.box[0]) * a, (g.box[3] - g.box[1]) * a, m]);
  }
  const pairs = [];
  for (const { box } of osm) {
    const [x, y] = mid(box);
    let best = reach;
    let hit;
    for (const dx of [-CELL, 0, CELL])
      for (const dy of [-CELL, 0, CELL])
        for (const g of grid.get(key(x + dx, y + dy)) ?? []) {
          const r = Math.hypot(
            g[0] - x,
            g[1] - y,
            g[2] - box[2] + box[0],
            g[3] - box[3] + box[1],
          );
          if (r < best) [best, hit] = [r, g];
        }
    if (hit) pairs.push([hit[4], [x, y]]);
  }
  const mean = (f) => pairs.reduce((s, q) => s + f(q), 0) / pairs.length;
  const [me, mn, mx, my] = [
    mean((q) => q[0][0]),
    mean((q) => q[0][1]),
    mean((q) => q[1][0]),
    mean((q) => q[1][1]),
  ];
  const v = mean(([g]) => (g[0] - me) ** 2 + (g[1] - mn) ** 2);
  a =
    mean(([g, o]) => (g[0] - me) * (o[0] - mx) - (g[1] - mn) * (o[1] - my)) / v;
  b =
    mean(([g, o]) => (g[1] - mn) * (o[0] - mx) + (g[0] - me) * (o[1] - my)) / v;
  c = mx - a * me - b * mn;
  d = my - b * me + a * mn;
  const r = pairs
    .map(([g, o]) => Math.hypot(toMap(g)[0] - o[0], toMap(g)[1] - o[1]))
    .sort((p, q) => p - q);
  error = r[r.length >> 1];
  console.log(`맞춤 ${pairs.length}쌍, 중심 차이 중앙값 ${error.toFixed(2)}px`);
}

// 4. 건물 안에 점을 찍어 가장 많이 겹치는 건물의 높이를 쓴다
const inside = (rings, x, y) => {
  let hit = false;
  for (const p of rings)
    for (let i = 0, j = p.length - 1; i < p.length; j = i++)
      if (
        p[i][1] > y !== p[j][1] > y &&
        x <
          ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
      )
        hit = !hit;
  return hit;
};
const cells = new Map();
for (const g of gis) {
  g.map = g.rings.map((r) => r.map(toMap));
  const xs = g.map.flat().map((q) => q[0]);
  const ys = g.map.flat().map((q) => q[1]);
  g.px = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  for (let x = Math.floor(g.px[0] / CELL); x <= g.px[2] / CELL; x++)
    for (let y = Math.floor(g.px[1] / CELL); y <= g.px[3] / CELL; y++) {
      const k = x * 1000 + y;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(g);
    }
}
const count = { 높이: 0, 층수: 0, 없음: 0, "겹치는 건물 없음": 0 };
const out = osm.map(({ p, box }) => {
  const votes = new Map();
  let n = 0;
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 9; j++) {
      const x = box[0] + ((i + 0.5) / 9) * (box[2] - box[0]);
      const y = box[1] + ((j + 0.5) / 9) * (box[3] - box[1]);
      if (!inside([p], x, y)) continue;
      n++;
      for (const g of cells.get(key(x, y)) ?? [])
        if (
          x >= g.px[0] &&
          x <= g.px[2] &&
          y >= g.px[1] &&
          y <= g.px[3] &&
          inside(g.map, x, y)
        )
          votes.set(g, (votes.get(g) ?? 0) + 1);
    }
  const top = [...votes].sort(
    (q, r) => (r[0].h > 0) - (q[0].h > 0) || r[1] - q[1],
  )[0];
  if (!top || top[1] < n * 0.3) {
    count["겹치는 건물 없음"]++;
    return 0;
  }
  count[top[0].kind]++;
  return Math.round(top[0].h * 10) / 10;
});
writeFileSync(url("../../src/map-heights.json"), JSON.stringify(out));
const known = out.filter((h) => h > 0).sort((p, q) => p - q);
const at = (q) => known[Math.floor(q * (known.length - 1))];
console.log(count, `${W}×${H}`, `1px = ${(1 / Math.hypot(a, b)).toFixed(3)}m`);
console.log(
  `높이 있음 ${known.length}/${out.length}동, 중앙값 ${at(0.5)}m, 90% ${at(0.9)}m, 99% ${at(0.99)}m, 최대 ${at(1)}m`,
);
