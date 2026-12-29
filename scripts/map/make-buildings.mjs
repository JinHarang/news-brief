// OpenStreetMap 건물 윤곽을 src/map-buildings.json으로 줄인다.
// 실행: node scripts/map/make-buildings.mjs
// 지도 데이터 © OpenStreetMap contributors (ODbL). 높이 정보는 없다.
import { readFileSync, writeFileSync } from "node:fs";

const url = (p) => new URL(p, import.meta.url);
const data = JSON.parse(readFileSync(url("map-data.json"), "utf8"));

// 바닥에 적힌 역·도로 이름을 가리는 건물은 세우지 않는다
const labels = [];
for (const [name, x, y] of data.stations) {
  const n = name.replace(/\(.*\)/, "");
  const half = (n.length + 1) * 19;
  const cx = n === "고속터미널" ? x - 130 : n === "강남" ? x + 85 : x;
  const cy = n === "고속터미널" || n === "강남" ? y : y + 45;
  labels.push([cx, cy, 0, half, 24], [x, y, 0, 22, 22]);
}
for (const [name, x, y, deg] of data.names)
  labels.push([x, y, (deg * Math.PI) / 180, name.length * 20, 24]);
const covers = (x, y) =>
  labels.some(([lx, ly, a, w, h]) => {
    const dx = x - lx;
    const dy = y - ly;
    return (
      Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) < w &&
      Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) < h
    );
  });

const out = [];
for (const part of data.building.split("M").slice(1)) {
  const p = part
    .replace("Z", "")
    .split("L")
    .map((s) => s.trim().split(" ").map(Number));
  const [a, b] = [p[0], p[p.length - 1]];
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.2) p.pop();
  if (p.length < 3 || p.some(([x, y]) => covers(x, y))) continue;
  if (p.every(([x, y]) => x < 0 || x > 3840 || y < 0 || y > 2160)) continue;
  out.push(p.flat().map((v) => Math.round(v * 2) / 2));
}
writeFileSync(url("../../src/map-buildings.json"), JSON.stringify(out));
console.log(out.length, "동");
