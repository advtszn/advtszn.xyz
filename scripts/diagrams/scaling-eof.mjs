// "the EOF rabbithole" in the scaling post: every request holds two file
// descriptors in nginx, one per side, so the limit runs out and the next
// request is turned away before it reaches the api.
//
// Build: node scripts/diagrams/scaling-eof.mjs
// Writes: src/content/writings/images/scaling-eof.svg

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { figure, k, scoped } from "./lib.mjs";
import { motionStyle, wired } from "./motion.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../../src/content/writings/images/scaling-eof.svg");

const LANES = [-62, -38, 22]; // requests that got through
const NAMES = ["req 1", "req 2", "req 500"];
const SKIP = -8; // the dots standing in for req 3 to 499
const LAST = 60; // the one that didn't
const STOP = 56; // where its line is cut off
const TRAY_H = 6;
const PEG = 11;
const PEG_H = 9;

const nginx = { x: 72, y: -80, w: 150, d: 176, r: 7 };
const inner = [98, 184]; // sockets facing the users, and facing the api
const api = { x: 276, y: -74, w: 52, d: 116, r: 4 };
const request = (y) => ({ x: -14, y: y - 9, w: 38, d: 18, r: 2.5 });
const peg = (x, y) => ({ x, y: y - PEG / 2, w: PEG, d: PEG, r: 2 });

const F = figure({
  width: 960,
  height: 460,
  extremes: [
    ...k.boxCorners(nginx, 0, 16),
    ...k.boxCorners(api, 0, 30),
    ...k.boxCorners({ x: -14, y: -71, w: 38, d: 142 }, 0, 4),
  ],
  pad: 26,
  azimuth: 58,
});
const { P, at, slab, flat, doc } = F;

const edges = [
  ...LANES.flatMap((y) => [
    {
      from: "users",
      to: "front",
      at: 0,
      path: [
        [24, y, 0],
        [nginx.x, y, 0],
        [nginx.x, y, TRAY_H],
        [inner[0], y, TRAY_H],
      ],
    },
    {
      from: "front",
      to: "back",
      at: 1,
      path: [
        [inner[0] + PEG, y, TRAY_H],
        [inner[1], y, TRAY_H],
      ],
    },
    {
      from: "back",
      to: "api",
      at: 2,
      path: [
        [inner[1] + PEG, y, TRAY_H],
        [nginx.x + nginx.w, y, TRAY_H],
        [nginx.x + nginx.w, y, 0],
        [api.x, y, 0],
      ],
    },
  ]),
  {
    from: "refused",
    to: [],
    at: 3,
    back: 4,
    path: [
      [24, LAST, 0],
      [STOP, LAST, 0],
    ],
  },
];

const nodes = {
  users: { at: 0, near: ["front", "back", "api"] },
  front: { at: 1, near: ["users", "back", "api"] },
  back: { at: 2, near: ["users", "front", "api"] },
  api: { at: 3, near: ["users", "front", "back"] },
  refused: { at: 3, near: [] },
};

const { lines, node, block } = wired(F, nodes, edges);

const small = { steps: 3, bevel: 0 };
const span = { y: LANES[0] - 8, d: LANES.at(-1) - LANES[0] + 16, r: 1 };
const sockets = (id, x) =>
  node(
    id,
    { x, w: PEG, ...span },
    TRAY_H,
    PEG_H,
    LANES.map((y) => slab(peg(x, y), TRAY_H, PEG_H, small)).join("") + dots(x + PEG / 2, TRAY_H),
  );

const base =
  slab(nginx, 0, TRAY_H, { steps: 8, bevel: 0 }) +
  flat([nginx.x + 10, nginx.y + nginx.d - 9], TRAY_H, "nginx · 1024/1024 descriptors");

// A request card with its name written on top.
const card = (y, text) =>
  slab(request(y), 0, 3, small) +
  flat([5, y + 2.3], 3, text, "label").replace("<text", '<text text-anchor="middle"');
const dots = (x, z) =>
  [-7, 0, 7]
    .map((d) => at([x, SKIP + d, z]))
    .map(([x, y]) => `<circle class="more" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.5"/>`)
    .join("");

// A cross on the floor where the refused request stops.
const cross = () => {
  const line = (a, b) => `<path class="fail" d="${k.segment([...a, 0], [...b, 0], P)}"/>`;
  const [x, y, r] = [STOP, LAST, 5];
  return line([x - r, y - r], [x + r, y + r]) + line([x - r, y + r], [x + r, y - r]);
};

const parts = [
  node(
    "users",
    { x: -14, w: 38, ...span },
    0,
    3,
    LANES.map((y, i) => card(y, NAMES[i])).join(""),
    dots(5, 0),
  ),
  sockets("front", inner[0]),
  sockets("back", inner[1]),
  block("api", api, 0, 30, "api"),
  node(
    "refused",
    request(LAST),
    0,
    3,
    card(LAST, "req 501"),
    cross() + flat([STOP - 14, LAST + 18], 0, "EOF", "label"),
  ),
].join("");

const svg = doc({
  label:
    "Why requests failed with EOF. Each request passing through nginx holds two file descriptors, one for the connection from the user and one for the connection to the api. With a limit of 1024 they run out at roughly 500 requests, so request 501 is turned away at nginx and never reaches the api.",
  layers: [base, lines, parts],
}).replace(
  "</style>",
  `${motionStyle({ nodes, edges, loop: 5.6, lift: 4 })}
  .pc { --bad:#ff8080; }
  .pc .more { fill:var(--soft); }
  .pc .fail { fill:none; stroke:var(--bad); stroke-width:1.8; stroke-linecap:round; }
  .pc .node.n-refused { --edge:var(--bad); --text:var(--bad); --wake:var(--bad); }
  .pc .e${edges.length - 1} ~ :is(.flow, .pulse, .dot) { stroke:var(--bad); }
</style>`,
);

writeFileSync(OUT, scoped(svg, "eof"));
console.log("wrote", OUT, `${(svg.length / 1024).toFixed(1)} KB`);
