"use strict";

window.FieldDeck = (() => {
  const defaults = {
    uniform: { name: "균일장", base: [0, 0, 0, 0], size: 2 },
    cycle: { name: "순환·방사", base: [1, 2, 0, 3], size: 2 },
    saddle: { name: "안장점", base: [0, 3, 1, 2], size: 2 },
    shear: { name: "분리·전단", base: [0, 0, 2, 2], size: 2 },
    diag: { name: "대각 합류", base: [0, 1, 1, 0], size: 2 },
    free: { name: "재설정·소거", size: 1 },
    rotate: { name: "일괄 회전", size: 2 }
  };

  const rotateCW = ([a, b, c, d]) => [c, a, d, b].map(direction => (direction + 1) % 4);

  function makeDeck() {
    const cards = [];
    const cycleNames = ["순환 ↻", "방사 안쪽", "순환 ↺", "방사 바깥"];
    for (const [type, { name, base }] of Object.entries(defaults)) {
      if (!base) {
        const special = type === "free" ? ["FREE"] : ["ROT", "ROT", "ROT", "ROT"];
        for (let i = 0; i < 4; i++) cards.push({ id: cards.length, type, name, ops: special.slice() });
        continue;
      }

      const seen = new Set();
      for (let turn = 0; turn < 4; turn++) {
        let ops = base.map(direction => (direction + turn) % 4);
        for (let orientation = 0; orientation < 4; orientation++, ops = rotateCW(ops)) {
          const key = ops.join(",");
          if (seen.has(key)) continue;
          const cardName = type === "cycle" ? cycleNames[seen.size] : name + " " + (seen.size + 1);
          cards.push({ id: cards.length, type, name: cardName, ops });
          seen.add(key);
        }
      }
    }
    if (cards.length !== 36) throw new Error("Expected 36 cards");
    return cards;
  }

  return { defaults, makeDeck };
})();
