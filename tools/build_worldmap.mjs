// 世界地図データ js/data/worldmap.js を作る。使い方：作業用フォルダで npm i d3-geo topojson-server topojson-client topojson-simplify、
// dl/units.geojson に Natural Earth の ne_50m_admin_0_map_units.geojson を置き、node build_worldmap.mjs 0.12（数字は簡略化の度合い）

import fs from "fs";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { topology } from "topojson-server";
import { merge } from "topojson-client";
import { presimplify, simplify, quantile } from "topojson-simplify";
const g = JSON.parse(fs.readFileSync("dl/units.geojson", "utf8"));
const GB = { ENG: "gb-eng", SCT: "gb-sct", WLS: "gb-wls", NIR: "gb-nir" };
const feats = g.features.filter(f => f.properties.ISO_A2_EH !== "AQ").map(f => {
  const p = f.properties;
  const k = GB[p.GU_A3] || (p.ISO_A2_EH && p.ISO_A2_EH !== "-99" ? p.ISO_A2_EH.toLowerCase() : "_" + p.GU_A3.toLowerCase());
  return { type: "Feature", properties: { k, lx: p.LABEL_X, ly: p.LABEL_Y, home: p.HOMEPART, ar: p.SU_A3 }, geometry: f.geometry };
});
let topo = topology({ c: { type: "FeatureCollection", features: feats } }, 1e5);
topo = presimplify(topo);
topo = simplify(topo, quantile(topo, Number(process.argv[2] || 0.35)));
const W = 1000;
const proj = geoNaturalEarth1().fitWidth(W, { type: "Sphere" });
// 南極を除いた範囲で高さを決める
const H = Math.ceil(proj([0, -58])[1]);
const path = geoPath(proj).digits(1);
const byKey = new Map();
for (const geom of topo.objects.c.geometries) {
  const k = geom.properties.k;
  if (!byKey.has(k)) byKey.set(k, []);
  byKey.get(k).push(geom);
}
const shapes = [];
for (const [k, geoms] of byKey) {
  const m = merge(topo, geoms);
  const d = path(m);
  if (!d) continue;
  // マーカー用：最大ポリゴンの重心と、全体の外接矩形
  let best = null, bestA = -1;
  for (const poly of m.coordinates) {
    const f = { type: "Polygon", coordinates: poly };
    const a = path.area(f);
    if (a > bestA) { bestA = a; best = f; }
  }
  // ラベル位置は Natural Earth の LABEL_X/Y（本土のもの）を使う
  const lab = geoms.find((g) => g.properties.home === 1) || geoms[0];
  const [cx, cy] = proj([lab.properties.lx, lab.properties.ly]);
  const [[x0, y0], [x1, y1]] = best ? path.bounds(best) : [[0, 0], [0, 0]];
  shapes.push({ k, d, c: [+cx.toFixed(1), +cy.toFixed(1)], s: +Math.max(x1 - x0, y1 - y0).toFixed(1) });
}
const out = `// 世界地図（Natural Earth 1:50m map units・パブリックドメイン）。tools/build_worldmap.mjs で生成
// k＝flagcdn の国コード（イギリスは gb-eng / gb-sct / gb-wls / gb-nir に分割）、c＝ラベル位置、s＝その大きさ(px)
window.WORLD_MAP = ${JSON.stringify({ w: W, h: H, shapes })};
`;
fs.writeFileSync("worldmap.js", out);
console.log("shapes", shapes.length, "bytes", out.length, "H", H);
// 地域ボタン用の表示範囲（経緯度の範囲を投影した外接矩形）
const box = (lon0, lat0, lon1, lat1) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) {
    const [x, y] = proj([lon0 + (lon1 - lon0) * i / 20, lat0 + (lat1 - lat0) * j / 20]);
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return [x0, y0, x1 - x0, y1 - y0].map((v) => +v.toFixed(1));
};
const regions = {
  europe: box(-12, 33, 45, 70), americas: box(-168, -56, -34, 70),
  asia: box(26, -48, 180, 56), africa: box(-26, -36, 56, 38),
};
fs.appendFileSync("worldmap.js", `window.WORLD_MAP.regions = ${JSON.stringify(regions)};\n`);
console.log(regions);
