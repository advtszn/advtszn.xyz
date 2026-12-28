// "redis streams" in the scaling post: a like changes the cached count at once
// and joins a stream; two consumer groups read it in batches.
//
// Build: node scripts/diagrams/scaling-streams.mjs
// Writes: src/content/writings/images/scaling-streams.svg

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { figure, k, scoped } from "./lib.mjs";
import { motionStyle, wired } from "./motion.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../../src/content/writings/images/scaling-streams.svg");

const H = 28;
const EVENTS = 14;

const api = { x: 0, y: -23, w: 50, d: 46, r: 4 };
const cache = { c: [25, 88], r: 18, h: 26 };
const stream = { x: 96, y: -20, w: 112, d: 40, r: 1 };
const persist = { x: 262, y: -66, w: 84, d: 38, r: 4 };
const counts = { x: 262, y: 28, w: 84, d: 38, r: 4 };

const F = figure({
  width: 960,
  height: 460,
  extremes: [
    ...k.boxCorners(api, 0, H),
    ...k.boxCorners({ x: 7, y: 70, w: 100, d: 36 }, 0, cache.h),
    ...k.boxCorners(persist, 0, H),
    ...k.boxCorners(counts, 0, H),
  ],
  pad: 28,
  azimuth: 58,
});
const { slab, flat, drum, doc } = F;

const cy = (b) => b.y + b.d / 2;
const east = (b) => b.x + b.w;
const FORK = 238; // where the stream\'s line splits

const edges = [
  {
    from: "api",
    to: "cache",
    at: 0,
    path: [
      [25, 23],
      [25, cache.c[1] - cache.r],
    ],
  },
  {
    from: "api",
    to: "stream",
    at: 0,
    path: [
      [east(api), 0],
      [stream.x, 0],
    ],
  },
  ...[
    ["persist", persist],
    ["counts", counts],
  ].map(([id, b]) => ({
    from: "stream",
    to: id,
    at: 2,
    path: [
      [east(stream), 0],
      [FORK, 0],
      [FORK, cy(b)],
      [b.x, cy(b)],
    ],
  })),
];

const nodes = {
  api: { at: 0, near: ["cache", "stream"] },
  cache: { at: 1, near: ["api"] },
  stream: { at: 1, near: ["api", "persist", "counts"] },
  persist: { at: 3, near: ["stream"] },
  counts: { at: 3, near: ["stream"] },
};

const { lines, node, block, floorLabel } = wired(F, nodes, edges);

const store = (id, { c: [x, y], r, h }, name) =>
  node(
    id,
    { x: x - r, y: y - r, w: 2 * r, d: 2 * r, r },
    0,
    h,
    drum(x, y, r, 0, h),
    flat([x + r + 8, y + 4], 0, name, "label"),
  );

// The stream: one thin card per event, in the order they came in.
const events = () => {
  const thick = 2.6;
  const pitch = (stream.w - thick) / (EVENTS - 1);
  const cards = Array.from({ length: EVENTS }, (_, i) => {
    const card = { x: stream.x + i * pitch, y: stream.y, w: thick, d: stream.d, r: 1 };
    return `<g class="leaf" style="--k:${i}">${slab(card, 0, 24, { steps: 3, bevel: 0 })}</g>`;
  });
  return node("stream", stream, 0, 24, cards.join(""), floorLabel(stream, "events stream"));
};

const parts = [
  block("api", api, 0, H, "api"),
  events(),
  block("persist", persist, 0, H, "save events"),
  block("counts", counts, 0, H, "adjust counts"),
  store("cache", cache, "redis · live count"),
].join("");

const svg = doc({
  label:
    "What happens to a like. The api updates the live count in Redis right away and appends an event to a Redis stream. Two consumer groups read the stream in batches: one saves the events, the other adjusts the engagement counts. Both run a few seconds behind the like.",
  layers: [lines, parts],
}).replace(
  "</style>",
  `${motionStyle({ nodes, edges, loop: 5.6 })}  figure .pc .n-stream { --fan:0px; }\n</style>`,
);

writeFileSync(OUT, scoped(svg, "streams"));
console.log("wrote", OUT, `${(svg.length / 1024).toFixed(1)} KB`);
