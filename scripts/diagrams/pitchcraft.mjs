// PitchCraft orchestrator-worker as an isometric line figure.
// The root sits in the middle: three researchers behind it, each answering on
// the line it was asked on, then the writer, then the deck in front.
//
// Build: node scripts/diagrams/pitchcraft.mjs
// Writes: src/assets/images/pitchcraft/orchestrator.svg

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { figure, k } from "./lib.mjs";
import { motionStyle, wired } from "./motion.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../../src/assets/images/pitchcraft/orchestrator.svg");

const COL = 128; // from one column to the next
const ROW = 118;
const W = 76;
const D = 46;
const H = 28;
const ROOT_H = 38;

const plan = (col, row, w = W, d = D) => ({
  x: col * COL + (W - w) / 2,
  y: row * ROW + (D - d) / 2,
  w,
  d,
  r: 4,
});

const brand = plan(0, 0);
const social = plan(1, 0);
const competitor = plan(2, 0);
const brief = { ...plan(0, 1, 48, 48), r: 3 };
const root = plan(1, 1, 80, 52);
const writer = plan(2, 1);
const deck = { ...plan(2, 2, 72, 50), y: 2 * ROW - 14 };
const SLIDE_H = 40;

const F = figure({
  width: 960,
  height: 500,
  extremes: [
    ...[brand, competitor, writer].flatMap((b) => k.boxCorners(b, 0, H)),
    ...k.boxCorners(brief, 0, 3),
    ...k.boxCorners(deck, 0, SLIDE_H),
  ],
  pad: 26,
  azimuth: 45,
});
const { P, at, slab, card, doc } = F;

const cx = (b) => b.x + b.w / 2;
const cy = (b) => b.y + b.d / 2;
const east = (b) => b.x + b.w;
const south = (b) => b.y + b.d;

const AISLE = south(social) + 18; // where the lines to the researchers part
const ask = (id, worker) => ({
  from: "root",
  to: id,
  at: 1,
  back: 2,
  path: [
    [cx(root), root.y],
    ...(worker === social
      ? []
      : [
          [cx(root), AISLE],
          [cx(worker), AISLE],
        ]),
    [cx(worker), south(worker)],
  ],
});

const edges = [
  {
    from: "brief",
    to: "root",
    at: 0,
    path: [
      [east(brief), cy(brief)],
      [root.x, cy(root)],
    ],
  },
  ask("brand", brand),
  ask("social", social),
  ask("competitor", competitor),
  {
    from: "root",
    to: "writer",
    at: 3,
    path: [
      [east(root), cy(root)],
      [writer.x, cy(writer)],
    ],
  },
  {
    from: "writer",
    to: "deck",
    at: 4,
    path: [
      [cx(writer), south(writer)],
      [cx(writer), deck.y],
    ],
  },
];

const nodes = {
  brief: { at: 0, near: ["root"] },
  root: { at: 1, near: ["brief", "brand", "social", "competitor", "writer"] },
  brand: { at: 2, near: ["root"] },
  social: { at: 2, near: ["root"] },
  competitor: { at: 2, near: ["root"] },
  writer: { at: 4, near: ["root", "deck"] },
  deck: { at: 5, near: ["writer"] },
};

const { lines, node, block, floorLabel } = wired(F, nodes, edges);
const f1 = (n) => n.toFixed(1);

// The deck: landscape slides standing one behind the other, facing the reader.
const COUNT = 7;
const THICK = 2.4;
const PITCH = (deck.d - THICK) / (COUNT - 1);
const slideFace = (y) => {
  const line = (cls, ...pts) =>
    `<path class="${cls}" d="M${pts
      .map(([x, z]) => at([deck.x + x, y, z]))
      .map((p) => `${f1(p[0])} ${f1(p[1])}`)
      .join("L")}"/>`;
  return (
    line("crease", [8, 32], [44, 32]) +
    line("rule", [8, 26.5], [34, 26.5]) +
    line("band", [8, 20], [32, 20], [32, 7], [8, 7], [8, 20]) +
    line("rule", [39, 19], [64, 19]) +
    line("rule", [39, 13.5], [64, 13.5]) +
    line("rule", [39, 8], [55, 8])
  );
};
const slides = Array.from({ length: COUNT }, (_, i) => {
  const plate = { x: deck.x, y: deck.y + i * PITCH, w: deck.w, d: THICK, r: 1 };
  const face = i === COUNT - 1 ? slideFace(plate.y + THICK) : "";
  return `<g class="leaf" style="--k:${i}">${slab(plate, 0, SLIDE_H, { steps: 3, bevel: 0 })}${face}</g>`;
}).join("");

// Back row to front row, left to right: nothing here overlaps out of order.
const parts = [
  block("brand", brand, 0, H, "brand-researcher"),
  block("social", social, 0, H, "social-listening"),
  block("competitor", competitor, 0, H, "competitor-analysis"),
  node("brief", brief, 0, 3, card(brief, 0, 3), floorLabel(brief, "brand name")),
  block("root", root, 0, ROOT_H, "root"),
  block("writer", writer, 0, H, "write-artifact"),
  node("deck", deck, 0, SLIDE_H, slides),
].join("");

const svg = doc({
  label:
    "Orchestrator-worker flow: a brand name goes to the root agent, which asks brand-researcher, social-listening and competitor-analysis at the same time. Their findings come back to the root, which briefs write-artifact, which outputs the deck.",
  layers: [lines, parts],
}).replace(
  "</style>",
  `${motionStyle({ nodes, edges, loop: 6.4 })}  figure .pc .n-deck { --fan:0px; }\n</style>`,
);

writeFileSync(OUT, svg);
console.log("wrote", OUT, `${(svg.length / 1024).toFixed(1)} KB`);
