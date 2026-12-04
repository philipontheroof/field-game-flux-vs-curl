"use strict";

window.FieldVisuals = (() => {
  const overviewSample = {
    1: "←", 4: "→", 8: "↑", 14: "↓", 24: "→", 39: "←",
    41: "↑", 54: "↓", 56: "←", 60: "→"
  };
  const playedCells = new Set([19, 20, 27, 28]);
  const arrows = ["↑", "→", "↓", "←"];
  const symbols = { FREE: "✦", ROT: "↻" };
  const played = [0, 0, 0, 0];
  const refill = [1, 2, 0, 3];

  function glyph(value) {
    const direction = typeof value === "number" ? value : arrows.indexOf(value);
    if (direction >= 0) {
      return `<span class="direction-glyph" data-direction="${direction}" aria-hidden="true"><span>${arrows[direction]}</span></span>`;
    }
    return symbols[value] ? `<span class="field-symbol">${symbols[value]}</span>` : "·";
  }

  function cardFace(ops, { label, overlay = false } = {}) {
    const kind = ops[0] === "FREE" ? "free" : ops[0] === "ROT" ? "rotate" : "standard";
    const description = label
      ? ` role="img" aria-label="${label}, ${ops.map(mark => arrows[mark] || symbols[mark]).join(" ")}"`
      : ' aria-hidden="true"';
    return `<span class="field-card field-card--${kind}${overlay ? " field-card--overlay" : ""}"${description}>
      <span class="field-card-grid">${ops.map(mark => `<span class="field-card-cell">${glyph(mark)}</span>`).join("")}</span>
    </span>`;
  }

  function cardBack() {
    return '<span class="field-card field-card--back" aria-hidden="true"><span class="field-card-seal">✦</span></span>';
  }

  function mountTurnScene(scene) {
    const handCard = (ops, chosen = false) =>
      `<div class="overview-card${chosen ? " chosen" : ""}">${cardFace(ops)}</div>`;
    scene.innerHTML = `
      <div class="overview-hand opponent">
        <span class="overview-hand-title c">보르텍스 · 공개 카드 3장</span>
        <div class="overview-card-row">${handCard([3, 3, 3, 3])}${handCard(refill)}${handCard([2, 2, 0, 0])}</div>
      </div>
      <div class="overview-center">
        <div class="overview-board-wrap">
          <div class="overview-board" role="img" aria-label="8행 8열 게임판 예시"></div>
          <div class="overview-target" aria-hidden="true"><div class="overview-target-box"></div></div>
        </div>
        <div class="overview-deck-area">
          <b class="overview-deck-title">공용 더미</b>
          <div class="overview-stack">${cardBack()}</div>
        </div>
      </div>
      <div class="overview-hand current">
        <span class="overview-hand-title f">오르비스 · 공개 카드 3장 <small>현재 차례</small></span>
        <div class="overview-card-row">${handCard(played, true)}${handCard([0, 1, 1, 0])}${handCard(["FREE"])}</div>
      </div>
      <div class="overview-fx-layer" aria-hidden="true"></div>`;
  }

  function renderTurnBoard(board, placed) {
    board.innerHTML = Array.from({ length: 64 }, (_, index) => {
      const value = placed && playedCells.has(index) ? 0 : overviewSample[index];
      return value == null ? '<span class="vacant">·</span>' : `<span>${glyph(value)}</span>`;
    }).join("");
  }

  function renderTurnFlight(scene, step) {
    scene.dataset.step = String(step);
    const layer = scene.querySelector(".overview-fx-layer");
    const slot = scene.querySelector(".overview-card.chosen");
    const target = scene.querySelector(".overview-target-box");
    const deck = scene.querySelector(".overview-stack");
    const isDraw = step === 2;

    renderTurnBoard(scene.querySelector(".overview-board"), isDraw);
    slot.innerHTML = cardFace(isDraw ? refill : played);
    target.innerHTML = step === 1 ? played.map(value => glyph(value)).join("") : "";
    layer.replaceChildren();
    if (step === 0 || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const bounds = scene.getBoundingClientRect();
    const from = (isDraw ? deck : slot).getBoundingClientRect();
    const to = (isDraw ? slot : target).getBoundingClientRect();
    if (!scene.offsetWidth || !bounds.width || !from.width || !to.width) return;

    // Reveal scales the whole scene. Convert the screen rectangles back to its own coordinates.
    const scale = bounds.width / scene.offsetWidth;
    const x = rect => (rect.left - bounds.left) / scale;
    const y = rect => (rect.top - bounds.top) / scale;
    const w = rect => rect.width / scale;
    const h = rect => rect.height / scale;
    const dx = x(to) - x(from) + (w(to) - w(from)) / 2;
    const dy = y(to) - y(from) + (h(to) - h(from)) / 2;
    const face = isDraw
      ? `<div class="overview-flip"><span>${cardBack()}</span><span>${cardFace(refill)}</span></div>`
      : cardFace(played);

    layer.innerHTML = `<div class="overview-fly-card ${isDraw ? "draw" : "place"}"
      style="--from-x:${x(from)}px;--from-y:${y(from)}px;--from-w:${w(from)}px;--from-h:${h(from)}px;--dx:${dx}px;--dy:${dy}px;--sx:${to.width / from.width};--sy:${to.height / from.height}">${face}</div>`;
  }

  function flowRing(region, kind, value, threshold, size) {
    const level = Math.min(1, Math.max(0, (Math.abs(value) - (threshold - 1)) / 7));
    const strength = (.48 + .52 * level).toFixed(2);
    const speed = (4.4 - 2.1 * level).toFixed(2);
    const lo = 50 / size;
    const hi = 100 - lo;
    const cw = `M${lo} ${lo}H${hi}V${hi}H${lo}Z`;
    const ccw = `M${lo} ${lo}V${hi}H${hi}V${lo}Z`;
    const trace = kind === "curl" && value > 0 ? ccw : cw;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const flow = kind === "flux"
      ? `<path d="${trace}" class="flux-pulse"/><path d="${trace}" class="flux-pulse second"/>`
      : `<path d="${trace}" class="curl-trail" pathLength="100"/>${still ? "" : `<circle class="curl-dot" r="1.35"><animateMotion path="${trace}" dur="${speed}s" repeatCount="indefinite"/></circle>`}`;
    return `<span class="field-region ${kind} ${value > 0 ? "positive" : "negative"}"
      style="grid-row:${region.r + 1}/span ${size};grid-column:${region.c + 1}/span ${size};--strength:${strength};--speed:${speed}s;--expand:${1 + .7 / size};--contract:${1 - .7 / size}">
      <svg class="field-svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path class="ring-trace" d="${trace}"/>${flow}</svg></span>`;
  }

  function effects(scores, mode = "both", threshold = 6, size = 4) {
    const rings = [];
    for (const region of scores) {
      for (const [kind, value] of [["flux", region.f], ["curl", region.g]]) {
        if ((mode === kind || mode === "both") && Math.abs(value) >= threshold) {
          rings.push({ region, kind, value });
        }
      }
    }
    return rings.sort((a, b) => Math.abs(a.value) - Math.abs(b.value))
      .map(({ region, kind, value }) => flowRing(region, kind, value, threshold, size)).join("");
  }

  return { glyph, cardFace, cardBack, mountTurnScene, renderTurnFlight, effects };
})();
