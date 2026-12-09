"use strict";

const { glyph, cardFace, mountTurnScene, renderTurnFlight, effects } = FieldVisuals;
const { defaults, makeDeck } = FieldDeck;
const directionNames = ["위", "오른쪽", "아래", "왼쪽"];
const factionNames = { flux: "오르비스", curl: "보르텍스" };
const example = [0, 3, 3, 0, 1, -1, -1, 0, 2, -1, -1, 1, 2, 2, 2, 1];
const byId = id => document.getElementById(id);
const grid = (size, fill) => Array.from({ length: size * size }, (_, i) =>
  fill(Math.floor(i / size), i % size, i));
const isInterior = (row, col) => row > 0 && row < 3 && col > 0 && col < 3;
const sign = value => value > 0 ? "+" + value : String(value).replace("-", "−");

const boardSample = Array(64).fill(-1);
for (const [index, direction] of [
  [5, 1], [6, 2], [11, 0], [13, 0], [14, 3], [17, 3], [18, 3],
  [19, 0], [20, 2], [21, 1], [23, 0], [25, 3], [29, 0], [31, 1],
  [32, 0], [33, 0], [35, 2], [36, 0], [37, 1], [44, 2], [45, 2],
  [46, 1], [50, 1], [52, 3], [55, 2], [60, 2]
]) {
  boardSample[index] = direction;
}

// Match the rulebook's contrib(): each side contributes independently at a corner.
const edges = [
  { matches: row => row === 0, flux: 0, curl: 3 },
  { matches: row => row === 3, flux: 2, curl: 1 },
  { matches: (_, col) => col === 0, flux: 3, curl: 2 },
  { matches: (_, col) => col === 3, flux: 1, curl: 0 }
];

function contribution(direction, row, col, kind) {
  if (direction < 0) return 0;

  let value = 0;
  for (const edge of edges) {
    if (!edge.matches(row, col)) continue;
    const positive = edge[kind];
    if (direction === positive) value += 1;
    if (direction === (positive + 2) % 4) value -= 1;
  }
  return value;
}

function total(board, kind) {
  return grid(4, (row, col, index) => contribution(board[index], row, col, kind))
    .reduce((sum, value) => sum + value, 0);
}

function renderBoard(host, size, label, paint) {
  host.style.setProperty("--size", size);
  host.setAttribute("role", "img");
  host.setAttribute("aria-label", label);
  host.innerHTML = grid(size, (row, col, index) => {
    const { mark, tone = "" } = paint(row, col, index);
    const shade = (row + col) % 2 ? " shade" : "";
    return `<span class="tile${shade} ${tone}">${mark}</span>`;
  }).join("");
}

renderBoard(byId("shared-board-grid"), 8, "화살표가 놓인 8 × 8 공용 보드 예시",
  (_, __, index) => ({
    mark: glyph(boardSample[index]),
    tone: boardSample[index] < 0 ? "blank" : ""
  }));

renderBoard(byId("area-board"), 8, "4×4 틀로 테두리를 고른 8×8 보드", (boardRow, boardCol, index) => {
  const row = boardRow - 1;
  const col = boardCol - 1;
  const insideFrame = row >= 0 && row < 4 && col >= 0 && col < 4;
  const tone = !insideFrame ? "outside" : isInterior(row, col) ? "inner" : "highlight";
  return { mark: glyph(boardSample[index]), tone };
});

renderBoard(byId("area-detail"), 4, "테두리 12칸에 체크 표시, 가운데 4칸은 제외",
  (row, col) => isInterior(row, col) ? { mark: "·", tone: "inner" } : { mark: "✓", tone: "highlight" });

const scoreLessons = {
  flux: [
    { label: "밖으로", direction: 0, symbol: "" },
    { label: "안으로", direction: 2, symbol: "" },
    { label: "변과 나란히", direction: 1, symbol: "" }
  ],
  curl: [
    { label: "반시계", direction: 3, symbol: "↺" },
    { label: "시계", direction: 1, symbol: "↻" },
    { label: "변을 가로질러", direction: 0, symbol: "" }
  ]
};

for (const [kind, lessons] of Object.entries(scoreLessons)) {
  const host = byId(kind + "-examples");
  lessons.forEach(({ label, direction, symbol }) => {
    const value = contribution(direction, 0, 1, kind);
    const figure = document.createElement("figure");
    figure.className = "panel";
    figure.innerHTML = `<h3>${label}</h3><div class="board"></div><figcaption>${sign(value)}${symbol ? ` <span class="curl-symbol">${symbol}</span>` : ""}</figcaption>`;
    renderBoard(figure.querySelector(".board"), 4,
      `윗변의 ${directionNames[direction]} 방향 화살표, ${sign(value)}점`,
      (row, col) => row === 0 && col === 1
        ? { mark: glyph(direction), tone: "highlight" }
        : { mark: isInterior(row, col) ? "" : "·", tone: isInterior(row, col) ? "inner" : "blank" });
    host.append(figure);
  });
}

function renderScoreReference(name, col, label) {
  const host = byId(name + "-scores");
  const scoreCell = (kind, value) => `<td class="${kind} ${value === 0 ? "muted" : ""}">${sign(value)}</td>`;
  host.innerHTML = `
    <thead><tr><th scope="col">화살표</th><th scope="col" class="flux">오르비스</th><th scope="col" class="curl">보르텍스</th></tr></thead>
    <tbody>${directionNames.map((direction, index) => `
      <tr${index === 0 ? ' class="score-example-row"' : ""}>
        <th scope="row">${glyph(index)} <span>${direction}</span></th>
        ${scoreCell("flux", contribution(index, 0, col, "flux"))}
        ${scoreCell("curl", contribution(index, 0, col, "curl"))}
      </tr>`).join("")}</tbody>`;

  renderBoard(byId(name + "-board"), 4, label, (row, column) => {
    if (row === 0 && column === col) return { mark: glyph(0), tone: "highlight" };
    if (isInterior(row, column)) return { mark: "", tone: "inner" };
    return { mark: "·", tone: row === 0 || (col === 0 && column === 0) ? "edge" : "blank" };
  });
}

renderScoreReference("edge", 1, "윗변에서 왼쪽 두 번째 칸에 위쪽 화살표");
renderScoreReference("corner", 0, "왼쪽 위 모서리에 위쪽 화살표");

renderBoard(byId("demo-arrows"), 4, "두 분파가 함께 사용하는 화살표 예시",
  (row, col, index) => ({ mark: glyph(example[index]), tone: isInterior(row, col) ? "inner" : "" }));

const exampleScores = { r: 0, c: 0, f: total(example, "flux"), g: total(example, "curl") };
for (const [kind, value] of [["flux", exampleScores.f], ["curl", exampleScores.g]]) {
  const scoreBoard = byId("demo-" + kind);
  scoreBoard.setAttribute("role", "group");
  scoreBoard.setAttribute("aria-label", factionNames[kind] + " 칸별 점수");
  scoreBoard.innerHTML = grid(4, (row, col, index) => {
    if (isInterior(row, col)) return '<span class="tile inner" aria-label="점수에서 제외">·</span>';

    const score = contribution(example[index], row, col, kind);
    return `<span class="tile score ${score === 0 ? "" : "highlight"}" aria-label="${row + 1}행 ${col + 1}열 ${sign(score)}점"><span>${glyph(example[index])}</span><b class="${score === 0 ? "zero" : ""}">${sign(score)}</b></span>`;
  }).join("");

  byId(kind + "-total").textContent = sign(value);
  byId(kind + "-effect").innerHTML = effects([exampleScores], kind);
}

function miniBoard(marks, tones = []) {
  return `<div class="mini" data-size="${marks.length === 1 ? 1 : 2}">${marks.map((mark, index) =>
    `<span class="tile ${tones[index] || ""}">${glyph(mark)}</span>`).join("")}</div>`;
}

const turnScene = byId("turn-scene");
const turnStages = document.querySelectorAll("[data-turn-stage]");
const turnDurations = [1550, 2550, 2950];
mountTurnScene(turnScene);
renderTurnFlight(turnScene, 0);

function showTurnStage(stage) {
  renderTurnFlight(turnScene, stage);
  for (const item of turnStages) {
    if (Number(item.dataset.turnStage) === stage) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  }
  motionTimer = window.setTimeout(() => showTurnStage((stage + 1) % turnDurations.length), turnDurations[stage]);
}

const deck = makeDeck();
const roster = byId("deck-roster");
for (const [type, { name }] of Object.entries(defaults)) {
  const cards = deck.filter(card => card.type === type);
  const category = document.createElement("div");
  category.className = "panel deck-category";
  category.dataset.deckType = type;
  category.innerHTML = `<h3>${name}<strong>${cards.length}장</strong></h3><div class="deck-cards">
    ${cards.map(card => cardFace(card.ops, { label: card.name })).join("")}</div>`;
  roster.append(category);
}

const cardExamples = {
  set: [
    ["원래", miniBoard([0, -1, -1, 3])],
    ["일반 카드", cardFace([0, 1, 1, 0], { label: "일반 카드" })],
    ["결과", miniBoard([0, 1, 1, 3], ["highlight kept", "highlight changed", "highlight changed", "highlight kept"])]
  ],
  free: [
    ["원래", miniBoard([1])],
    ["재설정·소거", cardFace(["FREE"], { label: "재설정·소거 카드" })],
    ["위로 지정", miniBoard([0], ["highlight changed"])]
  ],
  rotate: [
    ["원래", miniBoard([0, -1, 1, 3])],
    ["일괄 회전", cardFace(["ROT", "ROT", "ROT", "ROT"], { label: "일괄 회전 카드" })],
    ["시계 90° 결과", miniBoard([1, -1, 2, 0], ["highlight changed", "blank", "highlight changed", "highlight changed"])]
  ]
};

for (const [kind, samples] of Object.entries(cardExamples)) {
  const host = document.querySelector(`[data-card-example="${kind}"]`);
  host.innerHTML = samples.map(([label, visual], index) =>
    `${index ? `<span class="mini-connector" aria-hidden="true">${index === 1 ? "+" : "→"}</span>` : ""}<div class="card-diagram-step"><div class="mini-label">${label}</div>${visual}</div>`).join("");
}

function footprint(row, col, height, width, style, content = "") {
  return `<span class="${style}" style="grid-area:${row + 1} / ${col + 1} / span ${height} / span ${width}">${content}</span>`;
}

function addDiagram(host, { size, caption, label, paint, overlays, legend = "" }) {
  const figure = document.createElement("figure");
  figure.innerHTML = `<div class="board-shell"><div class="board"></div><div class="diagram-layer" style="--size:${size}" aria-hidden="true">${overlays}</div></div><figcaption>${caption}</figcaption>${legend}`;
  renderBoard(figure.querySelector(".board"), size, label || caption, paint);
  byId(host).append(figure);
}

for (const [caption, left, edgeClass] of [
  ["변 · 2칸 적용", 0, "board-boundary board-edge-top"],
  ["모서리 · 1칸 적용", 1, "board-boundary board-edge-tl"]
]) {
  addDiagram("overhang-example", {
    size: 3, caption,
    paint: (row, col) => ({ mark: "", tone: row === 0 || col < left ? "off" : "" }),
    overlays: footprint(0, 0, 2, 2, "card-footprint", cardFace([0, 0, 0, 0], { overlay: true })) +
      footprint(1, left, 2, 3 - left, edgeClass)
  });
}

for (const [caption, shift] of [["같은 자리 · 불가", 0], ["일부 겹침 · 가능", 1]]) {
  addDiagram("overlap-example", {
    size: 3, caption,
    paint: (row, col) => ({ mark: row < 2 && col < 2 ? glyph(0) : "" }),
    overlays: footprint(0, shift, 2, 2, `card-footprint${shift ? "" : " blocked-footprint"}`, cardFace([1, 1, 1, 1], { overlay: true })) +
      footprint(0, 0, 2, 2, "previous-footprint")
  });
}

function scoreLabel(f, g) {
  return `<span class="flux">오르비스 <b>${sign(f)}</b></span><span class="curl">보르텍스 <b>${sign(g)}</b></span>`;
}

const cardTop = 2;
const cardLeft = 3;
const maxCard = defaults.uniform.base;
for (const [caption, top, left] of [["윗변에서 만남", 2, 2], ["오른쪽 변에서 만남", 1, 0], ["모서리에서 만남", 2, 3]]) {
  const scores = { flux: 0, curl: 0 };
  for (const [index, direction] of maxCard.entries()) {
    const row = cardTop + Math.floor(index / 2) - top;
    const col = cardLeft + index % 2 - left;
    if (row < 0 || row > 3 || col < 0 || col > 3) continue;
    for (const kind of Object.keys(scores)) scores[kind] += contribution(direction, row, col, kind);
  }

  addDiagram("card-score-diagrams", {
    size: 8, caption,
    label: `같은 일반 카드가 ${caption}, 오르비스 ${sign(scores.flux)}, 보르텍스 ${sign(scores.curl)}`,
    paint: (row, col) => ({
      mark: "", tone: row >= top && row < top + 4 && col >= left && col < left + 4 &&
        (row === top || row === top + 3 || col === left || col === left + 3) ? "score-border-cell" : ""
    }),
    overlays: footprint(cardTop, cardLeft, 2, 2, "card-footprint", cardFace(maxCard, { overlay: true })) +
      footprint(top, left, 4, 4, "scoring-frame"),
    legend: `<div class="faction-scores">${scoreLabel(scores.flux, scores.curl)}</div>`
  });
}

const symmetryExample = [0, 0, 0, 0, 3, -1, -1, 0, 3, -1, -1, 0, 2, 1, 1, 2];
const symmetryBoard = byId("symmetry-board");
const symmetryStepButtons = Array.from(document.querySelectorAll("[data-sym-step]"));
let symmetryTurns = 0;
let symmetryUpdateTimer;
let symmetryLoopTimer;

renderBoard(symmetryBoard, 4, "화살표 방향을 90°씩 돌리는 4×4 보드",
  (row, col, index) => ({ mark: glyph(symmetryExample[index]), tone: isInterior(row, col) ? "inner" : "" }));

function symmetryBoardAt(stepIndex) {
  const mod = ((stepIndex % 4) + 4) % 4;
  return symmetryExample.map(direction => direction < 0 ? -1 : (direction + 3 * mod) % 4);
}

function renderSymmetryReadout(stepIndex) {
  const mod = ((stepIndex % 4) + 4) % 4;
  const board = symmetryBoardAt(mod);
  const score = { r: 0, c: 0, f: total(board, "flux"), g: total(board, "curl") };
  byId("symmetry-score").innerHTML = `
    <div class="sym-score-row flux${Math.abs(score.f) >= 8 ? " dominant" : ""}"><span>오르비스</span><b>${sign(score.f)}</b></div>
    <div class="sym-score-row curl${Math.abs(score.g) >= 8 ? " dominant" : ""}"><span>보르텍스</span><b>${sign(score.g)}</b></div>
  `;
  byId("symmetry-effect").innerHTML = effects([score]);
  for (const btn of symmetryStepButtons) {
    btn.classList.toggle("active", Number(btn.dataset.symStep) === mod);
  }
}

function applySymmetryTurns(turns, immediate = false) {
  symmetryTurns = turns;
  symmetryBoard.style.setProperty("--sym-deg", `${-90 * symmetryTurns}deg`);
  window.clearTimeout(symmetryUpdateTimer);
  if (immediate) {
    renderSymmetryReadout(symmetryTurns);
  } else {
    symmetryUpdateTimer = window.setTimeout(() => renderSymmetryReadout(symmetryTurns), 460);
  }
}

function scheduleSymmetryNext() {
  window.clearTimeout(symmetryLoopTimer);
  symmetryLoopTimer = window.setTimeout(() => {
    applySymmetryTurns(symmetryTurns + 1);
    scheduleSymmetryNext();
  }, 2200);
}

for (const btn of symmetryStepButtons) {
  btn.addEventListener("click", () => {
    const target = Number(btn.dataset.symStep);
    const currentMod = ((symmetryTurns % 4) + 4) % 4;
    const delta = (target - currentMod + 4) % 4 || 4;
    applySymmetryTurns(symmetryTurns + delta);
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      scheduleSymmetryNext();
    }
  });
}

applySymmetryTurns(0, true);
byId("symmetry-card-pair").innerHTML = `${cardFace([0, 0, 0, 0], { label: "균일장 위쪽 카드" })}
  <span aria-hidden="true">↶</span>${cardFace([3, 3, 3, 3], { label: "균일장 왼쪽 카드" })}`;

// Strategy slide builders (8x8 / 9x8 boards, 5x5 advantage maps, and defense overlays).
function makeEmptyBoard8() {
  return Array(64).fill(-1);
}

function applyCardToBoard8(board, ops, topRow, topCol) {
  const next = board.slice();
  for (let dr = 0; dr < 2; dr += 1) {
    for (let dc = 0; dc < 2; dc += 1) {
      const rr = topRow + dr;
      const cc = topCol + dc;
      if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && next[rr * 8 + cc] < 0) {
        next[rr * 8 + cc] = ops[dr * 2 + dc];
      }
    }
  }
  return next;
}

function region8(board, r, c) {
  let f = 0;
  let g = 0;
  for (let dr = 0; dr < 4; dr += 1) {
    for (let dc = 0; dc < 4; dc += 1) {
      const val = board[(r + dr) * 8 + (c + dc)];
      if (val < 0) continue;
      f += contribution(val, dr, dc, "flux");
      g += contribution(val, dr, dc, "curl");
    }
  }
  return { r, c, f, g };
}

function analyze8(board) {
  let bestF = { r: 0, c: 0, f: 0, g: 0 };
  let bestC = { r: 0, c: 0, f: 0, g: 0 };
  for (let r = 0; r <= 4; r += 1) {
    for (let c = 0; c <= 4; c += 1) {
      const score = region8(board, r, c);
      if (Math.abs(score.f) > Math.abs(bestF.f)) bestF = score;
      if (Math.abs(score.g) > Math.abs(bestC.g)) bestC = score;
    }
  }
  return {
    bestF,
    bestC,
    maxF: Math.abs(bestF.f),
    maxC: Math.abs(bestC.g)
  };
}

function buildStratBoard(host, board, opts = {}) {
  if (!host) return;
  const overhangTopRows = opts.overhangTopRows ?? (opts.overhangTop ? 1 : 0);
  const rows = 8 + overhangTopRows;
  const rowShift = overhangTopRows;
  const cellClasses = opts.cellClasses || {};
  const frames = opts.frames || [];
  const footprints = opts.footprints || [];
  const effectList = opts.effects || [];
  const effectMode = opts.effectMode || "both";
  const effectThreshold = opts.effectThreshold ?? 6;

  let tiles = "";
  for (let offRow = 0; offRow < overhangTopRows; offRow += 1) {
    const isBottomOffRow = offRow === overhangTopRows - 1;
    for (let c = 0; c < 8; c += 1) {
      const ghostOp = isBottomOffRow ? opts.overhangGhost?.[c] : undefined;
      const extra = ghostOp !== undefined ? " placed-card" : "";
      tiles += `<div class="tile off${extra}">${ghostOp !== undefined ? glyph(ghostOp) : ""}</div>`;
    }
  }

  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const val = board[r * 8 + c];
      const key = `${r},${c}`;
      const cls = cellClasses[key] ? ` ${cellClasses[key]}` : "";
      if (val < 0) {
        tiles += `<div class="tile empty${cls}"></div>`;
      } else {
        tiles += `<div class="tile${cls}">${glyph(val)}</div>`;
      }
    }
  }

  const boundary = overhangTopRows > 0
    ? footprint(overhangTopRows, 0, 8, 8, "board-boundary")
    : "";
  const fpHtml = footprints
    .map((fp) => footprint(fp.r + rowShift, fp.c, fp.h, fp.w, fp.style, fp.content || ""))
    .join("");
  const frameHtml = frames
    .map((fr) => {
      const tag = fr.tag ? `<span class="frame-tag">${fr.tag}</span>` : "";
      const inner = fr.innerHtml || "";
      const posClass = [
        fr.tagBottom ? "tag-bottom" : "",
        inner ? "has-adv-chip" : ""
      ].filter(Boolean).join(" ");
      const cls = posClass ? `${fr.style} ${posClass}` : fr.style;
      return footprint(fr.r + rowShift, fr.c, 4, 4, `scoring-frame ${cls}`, `${tag}${inner}`);
    })
    .join("");
  const effectsHtml = effectList.length
    ? `<div class="slide-effects eight">${effects(effectList, effectMode, effectThreshold, 4)}</div>`
    : "";

  const wrapClass = [
    "diagram-wrap",
    "board-strat-wrap",
    opts.compact ? "compact" : "",
    opts.large && overhangTopRows === 0 ? "large" : "",
    overhangTopRows === 1 ? "overhang-top" : "",
    overhangTopRows === 3 ? "overhang-top-3" : "",
    overhangTopRows === 1 && opts.large ? "overhang-large" : "",
    opts.extraClass || ""
  ].filter(Boolean).join(" ");

  const boardModClass = overhangTopRows === 3
    ? " board-overhang-3"
    : overhangTopRows === 1
      ? " board-overhang-top"
      : "";

  host.innerHTML = `
    <div class="${wrapClass}">
      <div class="board board-strat${boardModClass}" style="--size:8; --rows:${rows}">
        ${tiles}
      </div>
      <div class="diagram-layer">
        ${boundary}
        ${fpHtml}
        ${frameHtml}
      </div>
      ${effectsHtml}
      ${opts.overlayHtml || ""}
    </div>
  `;
}

function renderAdvMap(host, opts = {}) {
  if (!host) return;
  const baseBoard = applyCardToBoard8(makeEmptyBoard8(), defaults.uniform.base, 3, 3);
  const cutoffRows = new Set(opts.cutoffRows || []);
  const pinSet = new Set((opts.pins || []).map(([r, c]) => `${r},${c}`));

  let cells = "";
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      const { f, g } = region8(baseBoard, r, c);
      const af = Math.abs(f);
      const ac = Math.abs(g);
      const diff = af - ac;
      const delta = Math.abs(diff);
      const tone = diff >= 2 ? "pos2" : diff === 1 ? "pos1" : diff <= -2 ? "neg2" : diff === -1 ? "neg1" : "zero";
      const out = cutoffRows.has(r) ? " cutoff" : "";
      const pin = pinSet.has(`${r},${c}`) ? " pin" : "";
      const anim = opts.animateIds ? ` data-id="adv-cell-${r}-${c}"` : "";
      const label = delta > 0 ? `+${delta}` : "0";
      cells += `<div class="adv-cell ${tone}${out}${pin}"${anim}><strong>${label}</strong><small>${af}/${ac}</small></div>`;
    }
  }

  const bandHtml = opts.bandLabels
    ? `<div class="adv-band-bar"><span class="band-out">${opts.bandLabels[0]}</span><span class="band-in">${opts.bandLabels[1]}</span></div>`
    : "";

  host.innerHTML = `
    ${bandHtml}
    <div class="adv-grid-wrap">
      <div class="adv-grid">${cells}</div>
    </div>
  `;
}

function buildZoomBoard4(host, board8, topRow, topCol, opts = {}) {
  if (!host) return;
  const cellClasses = opts.cellClasses || {};
  let tiles = "";
  let f = 0;
  let g = 0;
  for (let dr = 0; dr < 4; dr += 1) {
    for (let dc = 0; dc < 4; dc += 1) {
      const val = board8[(topRow + dr) * 8 + (topCol + dc)];
      const isInner = dr > 0 && dr < 3 && dc > 0 && dc < 3;
      if (!isInner && val >= 0) {
        f += contribution(val, dr, dc, "flux");
        g += contribution(val, dr, dc, "curl");
      }
      const key = `${dr},${dc}`;
      const extra = cellClasses[key] ? ` ${cellClasses[key]}` : "";
      if (isInner) {
        tiles += `<div class="tile empty inner-cell">${val >= 0 ? glyph(val) : ""}</div>`;
      } else if (opts.remCell === key) {
        tiles += `<div class="tile rem-last${extra}">?</div>`;
      } else if (val < 0) {
        tiles += `<div class="tile empty${extra}"></div>`;
      } else {
        tiles += `<div class="tile${extra}">${glyph(val)}</div>`;
      }
    }
  }
  const swirlHtml = opts.showSwirl && Math.abs(g) >= 6
    ? `<div class="slide-effects four">${effects([{ r: 0, c: 0, f, g }], "curl", 6, 4)}</div>`
    : "";
  host.innerHTML = `
    <div class="diagram-wrap board-strat-wrap zoom-4">
      <div class="board board-strat board-four" style="--size:4">
        ${tiles}
      </div>
      ${swirlHtml}
    </div>
  `;
}

function buildCropBoard(host, board8, opts = {}) {
  if (!host) return;
  const { r0 = 0, c0 = 0, rows = 5, cols = 5 } = opts;
  const offGhost = opts.offRowGhost || {};
  const cellClasses = opts.cellClasses || {};
  const boundaries = opts.boundaries || [];
  const footprints = opts.footprints || [];
  const frames = opts.frames || [];

  let tiles = "";
  for (let lr = 0; lr < rows; lr += 1) {
    for (let lc = 0; lc < cols; lc += 1) {
      const r = r0 + lr;
      const c = c0 + lc;
      const key = `${r},${c}`;
      const cls = cellClasses[key] ? ` ${cellClasses[key]}` : "";
      if (r < 0 || r >= 8 || c < 0 || c >= 8) {
        const ghostOp = offGhost[key];
        const placedCls = ghostOp !== undefined ? " placed-card" : "";
        tiles += `<div class="tile off${placedCls}${cls}">${ghostOp !== undefined ? glyph(ghostOp) : ""}</div>`;
      } else {
        const val = board8[r * 8 + c];
        if (val < 0) tiles += `<div class="tile empty${cls}"></div>`;
        else tiles += `<div class="tile${cls}">${glyph(val)}</div>`;
      }
    }
  }

  const boundaryHtml = boundaries
    .map((b) => footprint(b.r - r0, b.c - c0, b.h, b.w, b.style))
    .join("");
  const fpHtml = footprints
    .map((fp) => footprint(fp.r - r0, fp.c - c0, fp.h, fp.w, fp.style, fp.content || ""))
    .join("");
  const frameHtml = frames
    .map((fr) => footprint(fr.r - r0, fr.c - c0, 4, 4, `scoring-frame ${fr.style}`))
    .join("");

  host.innerHTML = `
    <div class="diagram-wrap board-strat-wrap syn-crop syn-crop-${rows}">
      <div class="board board-strat board-crop-${rows}" style="--size:${cols}; --rows:${rows}">
        ${tiles}
      </div>
      <div class="diagram-layer">
        ${boundaryHtml}
        ${fpHtml}
        ${frameHtml}
      </div>
    </div>
  `;
}

function populateStrategySlides() {
  const deck = makeDeck();
  const findCard = (name) => deck.find((card) => card.name === name);
  const uniform1 = defaults.uniform.base; // [0, 0, 0, 0]
  const uniform2 = findCard("균일장 2").ops; // [1, 1, 1, 1]
  const saddle1 = defaults.saddle.base; // [0, 3, 1, 2]
  const saddle3 = findCard("안장점 3").ops; // [1, 0, 2, 3]
  const diag7 = findCard("대각 합류 7").ops; // [3, 0, 0, 3]
  const diag8 = findCard("대각 합류 8").ops; // [1, 0, 0, 1]

  // Slide 1: ↑↑/↑↑ center vs top edge / right edge
  const centerCardBoard = applyCardToBoard8(makeEmptyBoard8(), uniform1, 3, 3);
  const centerCellClasses = {
    "3,3": "placed-card",
    "3,4": "placed-card",
    "4,3": "placed-card",
    "4,4": "placed-card"
  };

  buildStratBoard(document.getElementById("strat-edge-single"), centerCardBoard, {
    cellClasses: centerCellClasses,
    frames: [
      { r: 0, c: 2, style: "flux-frame" },
      { r: 2, c: 4, style: "curl-frame" }
    ],
    overlayHtml: `<div class="hero-adv-overlay"><div class="adv-cell pos2 pin" style="grid-row:1;grid-column:3;"><strong>+2</strong><small>2/0</small></div><div class="adv-cell neg2 pin" style="grid-row:3;grid-column:5;"><strong>+2</strong><small>0/2</small></div></div>`
  });

  // Slide 2: Full 5x5 advantage map + uniform1 card graphic
  renderAdvMap(document.getElementById("strat-adv-full"), {
    pins: [[0, 2], [2, 4]]
  });
  const advCardHost = document.getElementById("strat-adv-card");
  if (advCardHost) {
    advCardHost.innerHTML = cardFace(uniform1, { label: "균일장 1" });
  }

  // Slide 3: Wall push (0, 3) with red out-of-bounds frame directly above yellow frame
  const wallBoard = applyCardToBoard8(makeEmptyBoard8(), uniform1, 0, 3);
  buildStratBoard(document.getElementById("strat-wall-board"), wallBoard, {
    overhangTopRows: 3,
    cellClasses: {
      "0,3": "placed-card",
      "0,4": "placed-card",
      "1,3": "placed-card",
      "1,4": "placed-card"
    },
    frames: [
      { r: -3, c: 2, style: "out-of-bounds-frame" },
      { r: 0, c: 2, style: "flux-frame" }
    ]
  });
  renderAdvMap(document.getElementById("strat-adv-wall"), {
    cutoffRows: [0, 1, 2]
  });

  // Slide 4: 2x1 Overhang (-1, 3) with red out-of-bounds frame directly above yellow frame
  const overhangBoard = applyCardToBoard8(makeEmptyBoard8(), uniform1, -1, 3);
  buildStratBoard(document.getElementById("strat-overhang-board"), overhangBoard, {
    overhangTopRows: 3,
    overhangGhost: { 3: 0, 4: 0 },
    cellClasses: {
      "0,3": "placed-card",
      "0,4": "placed-card"
    },
    footprints: [
      { r: -1, c: 3, h: 2, w: 2, style: "move-outline-a" }
    ],
    frames: [
      { r: -3, c: 2, style: "out-of-bounds-frame" },
      { r: 0, c: 2, style: "flux-frame" }
    ]
  });
  renderAdvMap(document.getElementById("strat-adv-overhang"), {
    cutoffRows: [0, 1, 2, 3]
  });

  // Slide 5: 4-board (2x2) zoomed crop comparison (greedy 5x5 vs lookahead synergy 6x6)
  const greedy1Board = applyCardToBoard8(makeEmptyBoard8(), saddle1, -1, 0);
  buildCropBoard(document.getElementById("strat-syn-g1"), greedy1Board, {
    r0: -1, c0: 0, rows: 5, cols: 5,
    offRowGhost: { "-1,0": saddle1[0], "-1,1": saddle1[1] },
    cellClasses: { "0,0": "move-a", "0,1": "move-a" },
    boundaries: [{ r: 0, c: 0, h: 4, w: 5, style: "board-boundary board-edge-tl" }],
    footprints: [{ r: -1, c: 0, h: 2, w: 2, style: "move-outline-a" }],
    frames: [{ r: 0, c: 0, style: "flux-frame" }]
  });

  const greedy2Board = applyCardToBoard8(greedy1Board, saddle3, -1, 2);
  buildCropBoard(document.getElementById("strat-syn-g2"), greedy2Board, {
    r0: -1, c0: 0, rows: 5, cols: 5,
    offRowGhost: { "-1,0": saddle1[0], "-1,1": saddle1[1], "-1,2": saddle3[0], "-1,3": saddle3[1] },
    cellClasses: { "0,0": "move-a", "0,1": "move-a", "0,2": "move-b", "0,3": "move-b" },
    boundaries: [{ r: 0, c: 0, h: 4, w: 5, style: "board-boundary board-edge-tl" }],
    footprints: [
      { r: -1, c: 0, h: 2, w: 2, style: "move-outline-a" },
      { r: -1, c: 2, h: 2, w: 2, style: "move-outline-b" }
    ],
    frames: [
      { r: 0, c: 0, style: "flux-frame" },
      { r: 0, c: 1, style: "curl-frame" }
    ]
  });

  const syn1Board = applyCardToBoard8(makeEmptyBoard8(), saddle1, 1, 4);
  buildCropBoard(document.getElementById("strat-syn-s1"), syn1Board, {
    r0: 1, c0: 2, rows: 6, cols: 6,
    cellClasses: { "1,4": "move-a", "1,5": "move-a", "2,4": "move-a", "2,5": "move-a" },
    boundaries: [{ r: 1, c: 2, h: 6, w: 6, style: "board-boundary board-edge-right" }],
    footprints: [{ r: 1, c: 4, h: 2, w: 2, style: "move-outline-a" }],
    frames: [
      { r: 2, c: 4, style: "flux-frame" },
      { r: 2, c: 2, style: "curl-frame" }
    ]
  });

  const syn2Board = applyCardToBoard8(syn1Board, saddle3, 5, 4);
  buildCropBoard(document.getElementById("strat-syn-s2"), syn2Board, {
    r0: 1, c0: 2, rows: 6, cols: 6,
    cellClasses: {
      "1,4": "move-a", "1,5": "move-a", "2,4": "move-a", "2,5": "move-a",
      "5,4": "move-b", "5,5": "move-b", "6,4": "move-b", "6,5": "move-b"
    },
    boundaries: [{ r: 1, c: 2, h: 6, w: 6, style: "board-boundary board-edge-right" }],
    footprints: [
      { r: 1, c: 4, h: 2, w: 2, style: "move-outline-a" },
      { r: 5, c: 4, h: 2, w: 2, style: "move-outline-b" }
    ],
    frames: [
      { r: 2, c: 4, style: "flux-frame" }
    ]
  });

  // Defense Slide 1: Real-game 9/12 perimeter · Curl 6 pts with active swirl & blinking threat cells
  const defLockBoard = [
    -1, -1, -1, -1, -1, -1, -1, -1,
    -1, -1, -1, -1, -1, -1, -1, -1,
    -1, -1, -1, -1, 3, 3, -1, -1,
    -1, 0, 2, -1, 1, 1, -1, -1,
    -1, 0, 2, -1, -1, -1, -1, -1,
    -1, 1, 1, -1, -1, 3, 0, -1,
    -1, 3, 3, 0, 2, 0, 3, -1,
    -1, -1, -1, 2, 2, -1, -1, -1
  ];
  const lockReg = region8(defLockBoard, 3, 1);
  buildStratBoard(document.getElementById("strat-def-setup"), defLockBoard, {
    cellClasses: {
      "4,4": "blink-danger",
      "5,4": "blink-danger"
    },
    frames: [{ r: 3, c: 1, style: "curl-frame" }],
    effects: [lockReg],
    effectMode: "curl",
    effectThreshold: 6
  });

  // Defense Slide 2: Zoomed 4x4 (3,1) comparing counter-direction defense vs 0-contribution 2-cell seal
  const defCounterBoard = applyCardToBoard8(defLockBoard, uniform1, 4, 4);
  buildZoomBoard4(document.getElementById("strat-def-counter"), defCounterBoard, 3, 1, {
    cellClasses: {
      "1,3": "block-cell",
      "2,3": "block-cell"
    },
    showSwirl: false
  });

  const uniform4 = findCard("균일장 4").ops; // [3, 3, 3, 3]
  const defZeroBoard = applyCardToBoard8(defLockBoard, uniform4, 4, 4);
  buildZoomBoard4(document.getElementById("strat-def-zero"), defZeroBoard, 3, 1, {
    cellClasses: {
      "1,3": "block-cell",
      "2,3": "block-cell"
    },
    remCell: "0,2",
    showSwirl: true
  });
}

populateStrategySlides();

// Opposing faction marks follow the radial and circulating arrow diagrams in the rulebook.
const emblems = {
  flux: "M38 25V7m-6 7 6-7 6 7 M51 38h18m-7-6 7 6-7 6 M38 51v18m-6-7 6 7 6-7 M25 38H7m7-6-7 6 7 6",
  curl: "M49 18H25m6-6-6 6 6 6 M58 49V25m6 6-6-6-6 6 M27 58h24m-6 6 6-6-6-6 M18 27v24m-6-6 6 6 6-6"
};

for (const emblem of document.querySelectorAll("[data-emblem]")) {
  emblem.innerHTML = `<svg viewBox="0 0 76 76" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="38" cy="38" r="28" opacity=".26"/><circle cx="38" cy="38" r="5" opacity=".64"/><path d="${emblems[emblem.dataset.emblem]}"/></svg>`;
}

const deckReady = Reveal.initialize({
  width: 960,
  height: 720,
  margin: 0,
  maxScale: Infinity,
  center: false,
  hash: true,
  transition: "fade",
  controlsTutorial: false,
  slideNumber: "c/t",
  plugins: [RevealNotes]
});

let motionTimer;

function syncPresentationMotion() {
  window.clearTimeout(motionTimer);
  window.clearTimeout(symmetryUpdateTimer);
  window.clearTimeout(symmetryLoopTimer);
  if (Reveal.isOverview() || Reveal.isPaused()) return;
  const current = Reveal.getCurrentSlide()?.id;
  if (current === "turn") showTurnStage(0);
  if (current === "symmetry") {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    applySymmetryTurns(0, true);
    if (!reducedMotion) scheduleSymmetryNext();
  }
}

for (const event of ["slidechanged", "overviewshown", "overviewhidden", "paused", "resumed"]) {
  Reveal.on(event, syncPresentationMotion);
}
deckReady.then(syncPresentationMotion);
