"use strict";

const directions = ["↑", "→", "↓", "←"];
const directionNames = ["위", "오른쪽", "아래", "왼쪽"];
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

function glyph(direction) {
  return directions[direction] || "·";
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

let area = 6;

function renderArea() {
  const top = Math.floor(area / 5);
  const left = area % 5;
  renderBoard(byId("area-board"), 8, "4×4 틀로 테두리를 고른 8×8 보드", (row, col, index) => {
    const r = row - top;
    const c = col - left;
    const inArea = r >= 0 && r < 4 && c >= 0 && c < 4;
    const tone = inArea ? (isInterior(r, c) ? "inner" : "highlight") : "outside";
    return { mark: glyph(boardSample[index]), tone };
  });
  byId("area-position").textContent = `${top + 1}행 ${left + 1}열`;
}

renderBoard(byId("area-detail"), 4, "테두리 12칸에 체크 표시, 가운데 4칸은 제외",
  (row, col) => isInterior(row, col) ? { mark: "·", tone: "inner" } : { mark: "✓", tone: "highlight" });
byId("previous-area").addEventListener("click", () => {
  area = (area + 24) % 25;
  renderArea();
});
byId("next-area").addEventListener("click", () => {
  area = (area + 1) % 25;
  renderArea();
});
renderArea();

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

renderBoard(byId("corner-board"), 4, "왼쪽 위 모서리에 위쪽을 가리키는 화살표",
  (row, col) => {
    if (row === 0 && col === 0) return { mark: "↑", tone: "highlight" };
    return { mark: isInterior(row, col) ? "" : "·", tone: "blank" + (row === 0 || col === 0 ? " edge" : "") };
  });

const demoArrows = byId("demo-arrows");
let demo = example.slice();
demoArrows.setAttribute("role", "group");
demoArrows.setAttribute("aria-label", "눌러서 방향을 바꾸는 4×4 보드");
demoArrows.innerHTML = grid(4, (row, col, index) =>
  `<button type="button" class="tile editable ${isInterior(row, col) ? "inner" : ""}" data-index="${index}"></button>`).join("");

function renderFlow(host, kind, value) {
  if (Math.abs(value) < 6) {
    host.replaceChildren();
    return;
  }
  const cw = "M12.5 12.5H87.5V87.5H12.5Z";
  const ccw = "M12.5 12.5V87.5H87.5V12.5Z";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const path = kind === "curl" && value > 0 ? ccw : cw;
  const effect = kind === "flux"
    ? `<path class="pulse" d="${path}"/><path class="pulse second" d="${path}"/>`
    : `<circle cx="${reducedMotion ? 12.5 : 0}" cy="${reducedMotion ? 12.5 : 0}" r="1.6">${reducedMotion ? "" : `<animateMotion path="${path}" dur="2.8s" repeatCount="indefinite"/>`}</circle>`;
  host.innerHTML = `<svg viewBox="0 0 100 100" class="${value < 0 ? "inward" : ""}"><path d="${path}" opacity=".4"/>${effect}</svg>`;
}

function renderDemo() {
  [...demoArrows.children].forEach((button, index) => {
    const name = directionNames[demo[index]] || "빈 칸";
    button.textContent = glyph(demo[index]);
    button.setAttribute("aria-label", `${Math.floor(index / 4) + 1}행 ${index % 4 + 1}열 ${name}, 방향 변경`);
  });

  for (const kind of ["flux", "curl"]) {
    const scoreBoard = byId("demo-" + kind);
    scoreBoard.setAttribute("role", "group");
    scoreBoard.setAttribute("aria-label", kind + " 칸별 점수");
    scoreBoard.innerHTML = grid(4, (row, col, index) => {
      if (isInterior(row, col)) return '<span class="tile inner" aria-label="점수에서 제외">·</span>';

      const score = contribution(demo[index], row, col, kind);
      return `<span class="tile score ${score === 0 ? "" : "highlight"}" aria-label="${row + 1}행 ${col + 1}열 ${sign(score)}점"><span>${glyph(demo[index])}</span><b class="${score === 0 ? "zero" : ""}">${sign(score)}</b></span>`;
    }).join("");

    const sum = total(demo, kind);
    byId(kind + "-total").textContent = sign(sum);
    renderFlow(byId(kind + "-effect"), kind, sum);
  }
}

const presetButtons = document.querySelectorAll("[data-preset]");
function selectPreset(active) {
  for (const button of presetButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.preset === active));
  }
}

demoArrows.addEventListener("click", event => {
  const tile = event.target.closest("[data-index]");
  if (!tile) return;
  const index = Number(tile.dataset.index);
  demo[index] = demo[index] === 3 ? -1 : demo[index] + 1;
  selectPreset("");
  renderDemo();
});

for (const button of presetButtons) {
  button.addEventListener("click", () => {
    const preset = button.dataset.preset;
    if (preset === "mix") {
      demo = example.slice();
    } else {
      const kind = preset[0] === "f" ? "flux" : "curl";
      const shift = preset[1] === "-" ? 2 : 0;
      demo = grid(4, (row, col) => {
        const edge = edges.find(item => item.matches(row, col));
        return edge ? (edge[kind] + shift) % 4 : -1;
      });
    }
    selectPreset(preset);
    renderDemo();
  });
}
selectPreset("mix");
renderDemo();

function miniTiles(marks, tones = []) {
  const size = marks.length === 1 ? 1 : 2;
  return `<div class="mini" data-size="${size}" style="--size:${size}">${marks.map((mark, i) =>
    `<span class="tile ${tones[i] || ""}">${mark}</span>`).join("")}</div>`;
}

document.querySelector("[data-hand]").innerHTML = [
  ["↑", "↑", "↑", "↑"],
  ["→", "↓", "↑", "←"],
  ["↻", "↻", "↻", "↻"]
].map((marks, index) => `<div class="${index === 0 ? "selected" : ""}">${miniTiles(marks)}</div>`).join("");

renderBoard(byId("turn-board"), 4, "보드의 2×2 영역에 화살표 네 개를 놓은 예시",
  (row, col) => row > 0 && row < 3 && col > 0 && col < 3
    ? { mark: "↑", tone: "highlight" } : { mark: "·", tone: "blank" });

const cardExamples = {
  set: [
    ["원래", ["↑", "·", "·", "←"]],
    ["카드", ["↑", "→", "→", "↑"]],
    ["결과", ["↑", "→", "→", "←"], ["highlight kept", "highlight changed", "highlight changed", "highlight kept"]]
  ],
  free: [
    ["원래", ["→"]],
    ["방향 지정", ["↑"], ["highlight changed"]],
    ["또는 소거", ["·"], ["highlight changed"]]
  ],
  rotate: [
    ["원래", ["↑", "·", "→", "←"]],
    ["시계 90°", ["↻", "↻", "↻", "↻"]],
    ["결과", ["→", "·", "↓", "↑"], ["highlight changed", "blank", "highlight changed", "highlight changed"]]
  ]
};

for (const [kind, samples] of Object.entries(cardExamples)) {
  const host = document.querySelector(`[data-card-example="${kind}"]`);
  const joins = kind === "free" ? ["→", "/"] : ["+", "→"];
  host.innerHTML = samples.map(([label, marks, tones], index) =>
    `${index ? `<span class="mini-connector" aria-hidden="true">${joins[index - 1]}</span>` : ""}<div><div class="mini-label">${label}</div>${miniTiles(marks, tones)}</div>`).join("");
}

function placementDiagram(hostId, caption, label, paint) {
  const figure = document.createElement("figure");
  figure.innerHTML = `<div class="board"></div><figcaption>${caption}</figcaption>`;
  renderBoard(figure.querySelector(".board"), 3, label, paint);
  byId(hostId).append(figure);
}

for (const [caption, leftOutside] of [["변 · 안쪽 2칸", false], ["모서리 · 안쪽 1칸", true]]) {
  placementDiagram("overhang-example", caption, caption + "에만 적용하는 예시", (row, col) => {
    const outside = row === 0 || (col === 0 && leftOutside);
    const cardCell = row < 2 && col < 2;
    return { mark: cardCell ? "↑" : "·", tone: outside ? "off" : cardCell ? "placed" : "blank" };
  });
}

for (const [caption, shift] of [["완전히 같음 · 불가", 0], ["일부 겹침 · 가능", 1]]) {
  placementDiagram("overlap-example", caption, caption, (row, col) => {
    const previous = row < 2 && col < 2;
    const current = row < 2 && col >= shift && col < shift + 2;
    if (current && previous) {
      return shift ? { mark: "↑", tone: "highlight" } : { mark: "×", tone: "blocked" };
    }
    return { mark: previous ? "↑" : current ? "→" : "·", tone: current ? "placed" : previous ? "highlight" : "blank" };
  });
}

function renderSymmetry(suffix, board) {
  renderBoard(byId("symmetry-" + suffix), 4, "화살표 방향 회전 비교용 4×4 보드",
    (row, col, index) => ({ mark: glyph(board[index]), tone: isInterior(row, col) ? "inner" : "highlight" }));
  byId("symmetry-score-" + suffix).innerHTML =
    `<span class="flux">Flux ${sign(total(board, "flux"))}</span> · <span class="curl">Curl ${sign(total(board, "curl"))}</span>`;
}

const symmetryExample = [3, 1, 0, 0, 0, -1, -1, 1, 3, -1, -1, 0, 2, 1, 2, 2];
renderSymmetry("before", symmetryExample);
renderSymmetry("after", symmetryExample.map(direction => direction < 0 ? -1 : (direction + 3) % 4));

// Opposing faction marks follow the radial and circulating arrow diagrams in the rulebook.
const emblems = {
  flux: "M38 25V7m-6 7 6-7 6 7 M51 38h18m-7-6 7 6-7 6 M38 51v18m-6-7 6 7 6-7 M25 38H7m7-6-7 6 7 6",
  curl: "M49 18H25m6-6-6 6 6 6 M58 49V25m6 6-6-6-6 6 M27 58h24m-6 6 6-6-6-6 M18 27v24m-6-6 6 6 6-6"
};

for (const emblem of document.querySelectorAll("[data-emblem]")) {
  emblem.innerHTML = `<svg viewBox="0 0 76 76" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="38" cy="38" r="28" opacity=".26"/><circle cx="38" cy="38" r="5" opacity=".64"/><path d="${emblems[emblem.dataset.emblem]}"/></svg>`;
}

Reveal.initialize({
  width: 960,
  height: 720,
  margin: 0,
  maxScale: Infinity,
  center: false,
  hash: true,
  transition: "fade",
  controlsTutorial: false,
  plugins: [RevealNotes]
});
