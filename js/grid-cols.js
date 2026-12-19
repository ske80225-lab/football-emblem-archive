/* ==========================================================
   一覧の列数を変える（iPhone の写真アプリのように）
   ・スマホ：一覧の上で2本指ピンチ。広げると列が減って大きく、つまむと列が増えて小さく
   ・PC：トラックパッドのピンチ（= Ctrl＋ホイール）でも同じ
   ・指の間にあったカードが、列数が変わっても指の位置に残るようスクロールを補正
   ・選んだ列数は localStorage に保存（端末ごと）。幅に対して多すぎる列数は自動で減らす
   ========================================================== */
(function () {
  const grid = document.getElementById("clubGrid");
  if (!grid) return;

  const KEY = "emblem.gridCols";
  const MIN_CARD = 48;   // カードの最小幅(px)。これで列数の上限が決まる
  const MAX_COLS = 16;
  let cols = Number(localStorage.getItem(KEY)) || 0; // 0 = 画面幅に応じた既定の列数

  const currentCols = () => getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length;
  const maxCols = () => Math.max(1, Math.min(MAX_COLS, Math.floor(grid.clientWidth / MIN_CARD)));

  function apply() {
    if (cols) {
      grid.style.setProperty("--cols", Math.min(cols, maxCols()));
      grid.classList.add("club-grid--cols");
    } else {
      grid.classList.remove("club-grid--cols");
    }
  }

  // 列数を n にする。anchor（画面上の y）にあったカードが同じ高さに残るようにする
  function setCols(n, anchorX, anchorY) {
    n = Math.max(1, Math.min(maxCols(), n));
    if (n === currentCols()) return;
    const hit = document.elementFromPoint(anchorX, anchorY)?.closest(".club-grid > li");
    const li = hit || [...grid.children].find((c) => c.getBoundingClientRect().bottom > anchorY);
    const before = li?.getBoundingClientRect();
    // カードの中のどの高さに指があったか（割合）を保つ
    const ratio = before ? (anchorY - before.top) / before.height : 0;
    cols = n;
    localStorage.setItem(KEY, String(n));
    apply();
    if (li) {
      const after = li.getBoundingClientRect();
      window.scrollBy(0, after.top + after.height * ratio - anchorY);
    }
  }

  /* ---------- スマホ：2本指ピンチ ---------- */
  let pinch = null;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const mid = (t) => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2];

  grid.addEventListener("touchstart", (e) => {
    if (e.touches.length === 2) {
      e.preventDefault(); // ページ自体の拡大を止める
      pinch = { d: dist(e.touches), cols: currentCols() };
    }
  }, { passive: false });

  grid.addEventListener("touchmove", (e) => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    const scale = dist(e.touches) / pinch.d;
    // 広げる(scale>1)ほど列を減らす（指の間隔が2倍なら列数は半分）
    const n = Math.round(pinch.cols / scale);
    const [x, y] = mid(e.touches);
    setCols(n, x, y);
  }, { passive: false });

  const endPinch = (e) => { if (e.touches.length < 2) pinch = null; };
  grid.addEventListener("touchend", endPinch);
  grid.addEventListener("touchcancel", endPinch);
  // iOS Safari 独自のピンチ拡大も止める
  grid.addEventListener("gesturestart", (e) => e.preventDefault());

  /* ---------- PC：トラックパッドのピンチ / Ctrl＋ホイール ---------- */
  let acc = 0;
  window.addEventListener("wheel", (e) => {
    if (!e.ctrlKey || !grid.contains(e.target)) return;
    e.preventDefault(); // ブラウザの拡大を止める
    acc += e.deltaY;
    const STEP = 40;
    if (Math.abs(acc) < STEP) return;
    const step = Math.sign(acc);
    acc = 0;
    setCols(currentCols() + step, e.clientX, e.clientY); // 広げる(deltaY<0)で列が減る
  }, { passive: false });

  // 幅が変わったら上限を超えないよう合わせ直す
  new ResizeObserver(apply).observe(grid);
  apply();
})();
