/* ==========================================================
   検索パネルの世界地図（Country を地図から選ぶ）
   ・WORLD_MAP（js/data/worldmap.js）の国境を SVG で描く
   ・COUNTRIES にある国だけ押せる。小さい国は丸いマーカーも出す
   ・ドラッグで移動、ホイール／ピンチ／±ボタンで拡大縮小、地域ボタンで移動
   ・表示範囲の縦横比は SVG の実際の大きさに合わせる（モーダルの形に追従）
   使い方：CountryMap.mount(要素, { onToggle(key), isSelected(key) }) → { sync(), showRegion(key) }
   ========================================================== */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const MIN_W = 40;          // 最大ズーム時の表示幅（地図座標）
  const MARKER_PX = 12;      // この大きさ(px)より小さく見える国はマーカーも出す
  const REGIONS = [
    { key: "world", name: "World" },
    { key: "europe", name: "Europe" },
    { key: "americas", name: "Americas" },
    { key: "asia", name: "Asia" },
    { key: "africa", name: "Africa" },
  ];

  function mount(root, { onToggle, isSelected }) {
    const M = window.WORLD_MAP;
    const byFlag = new Map(COUNTRIES.map((c) => [c.flag, c]));
    const full = { x: 0, y: 0, w: M.w, h: M.h };
    let vb = { ...full };

    root.innerHTML = `
      <div class="country-map__regions" role="group" aria-label="地域">
        ${REGIONS.map((r) => `<button type="button" class="map-region" data-region="${r.key}">${r.name}</button>`).join("")}
      </div>
      <div class="country-map__stage">
        <svg class="country-map__svg" viewBox="0 0 ${M.w} ${M.h}" role="group" aria-label="世界地図"></svg>
        <div class="country-map__zoom">
          <button type="button" data-zoom="in" aria-label="拡大">+</button>
          <button type="button" data-zoom="out" aria-label="縮小">−</button>
        </div>
        <p class="country-map__tip" aria-hidden="true"></p>
      </div>
      <p class="country-map__selected"></p>`;

    const svg = root.querySelector("svg");
    const tip = root.querySelector(".country-map__tip");
    const selectedLine = root.querySelector(".country-map__selected");
    const land = document.createElementNS(NS, "g");
    const markers = document.createElementNS(NS, "g");
    land.setAttribute("class", "map-land");
    markers.setAttribute("class", "map-markers");
    svg.append(land, markers);

    // 国境：収録国は後から描いて、隣国の線に隠れないようにする
    const shapes = [...M.shapes].sort((a, b) => byFlag.has(a.k) - byFlag.has(b.k));
    const smallOnes = [];
    for (const s of shapes) {
      const country = byFlag.get(s.k);
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", s.d);
      if (country) {
        p.setAttribute("class", "map-country");
        p.dataset.country = country.key;
        if (s.s < MARKER_PX * 2) smallOnes.push({ s, country });
      } else {
        p.setAttribute("class", "map-other");
      }
      land.append(p);
    }
    for (const { s, country } of smallOnes) {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", s.c[0]);
      c.setAttribute("cy", s.c[1]);
      c.setAttribute("class", "map-marker");
      c.dataset.country = country.key;
      c.dataset.size = s.s;
      markers.append(c);
    }

    /* ---------- 表示範囲 ---------- */

    const pxPerUnit = () => (svg.clientWidth || M.w) / vb.w;

    function apply() {
      svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
      const unit = 1 / pxPerUnit();
      svg.style.setProperty("--stroke", unit * 0.6);
      // マーカーは画面上で一定の大きさ。実際の国が十分大きく見えるときは消す
      markers.querySelectorAll("circle").forEach((c) => {
        const big = c.dataset.size * pxPerUnit() >= MARKER_PX;
        c.setAttribute("r", big ? 0 : unit * 5);
      });
    }

    // 表示枠の 縦÷横。まだ大きさが無いときは地図そのものの比率
    const aspect = () => (svg.clientWidth && svg.clientHeight ? svg.clientHeight / svg.clientWidth : full.h / full.w);

    // 幅は「世界全体」〜「最大ズーム」の間。地図より枠が大きい向きは中央に寄せる
    function clamp(v) {
      const w = Math.min(full.w, Math.max(MIN_W, v.w));
      const h = w * aspect();
      const fit = (pos, size, max) => (size >= max ? (max - size) / 2 : Math.min(max - size, Math.max(0, pos)));
      return { w, h, x: fit(v.x, w, full.w), y: fit(v.y, h, full.h) };
    }

    // 地図座標 (cx, cy) を中心に factor 倍ズーム（>1 で拡大）
    function zoomAt(factor, cx, cy) {
      const w = vb.w / factor;
      vb = clamp({ w, x: cx - (cx - vb.x) / factor, y: cy - (cy - vb.y) / factor });
      apply();
    }

    // 地図座標の範囲 [x, y, w, h] が全部入るように表示
    function fitBox([x, y, w, h]) {
      const W = Math.max(w, h / aspect()) * 1.08; // 端が切れないよう少し余白
      vb = clamp({ w: W, x: x + w / 2 - W / 2, y: y + h / 2 - (W * aspect()) / 2 });
      apply();
    }

    function showRegion(key) {
      fitBox(key === "world" ? [0, 0, full.w, full.h] : M.regions[key]);
    }

    // 枠の大きさが変わったら、中心を保ったまま比率だけ合わせ直す
    function refit() {
      const cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2;
      vb = clamp({ w: vb.w, x: cx - vb.w / 2, y: cy - (vb.w * aspect()) / 2 });
      apply();
    }

    const toMap = (clientX, clientY) => {
      const r = svg.getBoundingClientRect();
      return [vb.x + (clientX - r.left) / r.width * vb.w, vb.y + (clientY - r.top) / r.height * vb.h];
    };

    /* ---------- 操作 ---------- */

    root.addEventListener("click", (e) => {
      const r = e.target.closest("[data-region]");
      if (r) return showRegion(r.dataset.region);
      const z = e.target.closest("[data-zoom]");
      if (z) return zoomAt(z.dataset.zoom === "in" ? 1.6 : 1 / 1.6, vb.x + vb.w / 2, vb.y + vb.h / 2);
    });

    svg.addEventListener("wheel", (e) => {
      e.preventDefault();
      const [cx, cy] = toMap(e.clientX, e.clientY);
      zoomAt(Math.exp(-e.deltaY * 0.002), cx, cy);
    }, { passive: false });

    // ドラッグで移動・2本指でピンチ。動かした後のクリックは国の選択にしない
    const pointers = new Map();
    let moved = false, start = null, pinch = null;

    svg.addEventListener("pointerdown", (e) => {
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      svg.setPointerCapture(e.pointerId);
      if (pointers.size === 1) { moved = false; start = { x: e.clientX, y: e.clientY, vb: { ...vb } }; }
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), w: vb.w };
        moved = true;
      }
    });
    svg.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) {
        hover(e);
        return;
      }
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2 && pinch) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const [cx, cy] = toMap((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        // 指の間隔の比で、ピンチ開始時の幅から目標の幅を決める
        zoomAt(vb.w / (pinch.w * pinch.d / d), cx, cy);
        return;
      }
      if (pointers.size === 1 && start) {
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (!moved && Math.hypot(dx, dy) < 5) return;
        moved = true;
        tip.hidden = true;
        const k = start.vb.w / svg.getBoundingClientRect().width;
        vb = clamp({ w: start.vb.w, x: start.vb.x - dx * k, y: start.vb.y - dy * k });
        apply();
      }
    });
    const release = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (pointers.size === 0) start = null;
    };
    svg.addEventListener("pointerup", (e) => {
      const wasDrag = moved;
      release(e);
      if (wasDrag || pointers.size) return;
      // ポインターをキャプチャしているので e.target は svg になる。離した位置の要素から国を探す
      const t = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-country]");
      if (t && svg.contains(t)) onToggle(t.dataset.country);
    });
    svg.addEventListener("pointercancel", release);

    // ホバーで国名を表示（マウスのみ）
    function hover(e) {
      const t = e.pointerType === "mouse" && e.target.closest("[data-country]");
      if (!t) { tip.hidden = true; return; }
      const c = lookup(COUNTRIES, t.dataset.country);
      const r = svg.getBoundingClientRect();
      tip.textContent = c.name;
      tip.style.left = `${e.clientX - r.left}px`;
      tip.style.top = `${e.clientY - r.top}px`;
      tip.hidden = false;
    }
    svg.addEventListener("pointerleave", () => { tip.hidden = true; });

    /* ---------- 選択状態の反映 ---------- */

    function sync() {
      root.querySelectorAll("[data-country]").forEach((n) => {
        n.classList.toggle("is-selected", isSelected(n.dataset.country));
      });
      const names = COUNTRIES.filter((c) => isSelected(c.key)).map((c) => c.name);
      selectedLine.textContent = names.length ? `選択中：${names.join("、")}` : "国をタップして選択（複数可）";
      refit();
    }

    tip.hidden = true;
    // 縦長の画面（スマホ）では世界全体だと小さすぎるので、最初はヨーロッパを出す
    if (aspect() > 1) showRegion("europe");
    return { sync, showRegion };
  }

  window.CountryMap = { mount };
})();
