// Request path for "scaling an api to 1000 concurrent users", as an
// isometric line figure: users -> nginx -> two PM2 workers on one 2-core EC2
// box -> one group of stores, MongoDB Atlas and Redis. The api goes through a
// single data layer, so one line reaches the group, not one per store.
//
// Build: node scripts/diagrams/scaling.mjs
// Writes: src/content/writings/images/scaling-architecture.svg

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { figure, k, scoped } from "./lib.mjs";
import { motionStyle, wired } from "./motion.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../../src/content/writings/images/scaling-architecture.svg");

const EC2_H = 6;
const PM2_H = 4;
const Z1 = EC2_H; // top of the EC2 tray
const Z2 = EC2_H + PM2_H; // top of the PM2 tray
const H = 32;

const users = { x: -262, y: -24, w: 48, d: 48, r: 3 };
const ec2 = { x: -180, y: -112, w: 252, d: 212, r: 8 };
const nginx = { x: -160, y: -20, w: 56, d: 40, r: 4 };
const pm2 = { x: -72, y: -96, w: 128, d: 180, r: 6 };
const w1 = { x: -56, y: -78, w: 92, d: 40, r: 4 };
const w2 = { x: -56, y: 22, w: 92, d: 40, r: 4 };
const LANE = -8; // the middle of the cluster, and of the stores
const stores = { x: 98, y: LANE - 76, w: 152, d: 164, r: 6 };
const mongo = { c: [162, LANE - 42], r: 20, h: 36 };
const redis = { c: [162, LANE + 44], r: 20, h: 28 };

const F = figure({
  width: 960,
  height: 460,
  extremes: [
    ...k.boxCorners(users, 0, 3),
    ...k.boxCorners(ec2, 0, Z2 + H + 6),
    ...k.boxCorners(stores, 0, 42),
  ],
  pad: 12,
  azimuth: 58,
});
const { P, cube, card, drum, slab, flat, painted, doc, midOf } = F;

const cy = (b) => b.y + b.d / 2;
const east = (b) => b.x + b.w;

const toWorker = (w, lane) => [
  [east(nginx), lane, Z1],
  [-88, lane, Z1],
  [-88, cy(w), Z1],
  [pm2.x, cy(w), Z1],
  [pm2.x, cy(w), Z2],
  [w.x, cy(w), Z2],
];

const edges = [
  {
    from: "users",
    to: "nginx",
    at: 0,
    back: 5,
    path: [
      [east(users), 0, 0],
      [ec2.x, 0, 0],
      [ec2.x, 0, Z1],
      [nginx.x, 0, Z1],
    ],
  },
  { from: "nginx", to: "core1", at: 1, back: 4, path: toWorker(w1, -8) },
  { from: "nginx", to: "core2", at: 1, back: 4, path: toWorker(w2, 8) },
  {
    from: ["core1", "core2"],
    to: ["mongo", "redis"],
    at: 2,
    back: 3,
    path: [
      [east(pm2), LANE, Z2],
      [east(pm2), LANE, Z1],
      [east(ec2), LANE, Z1],
      [east(ec2), LANE, 0],
      [stores.x, LANE, 0],
    ],
  },
];

const nodes = {
  users: { at: 0, near: ["nginx"] },
  nginx: { at: 1, near: ["users", "core1", "core2"] },
  core1: { at: 2, near: ["nginx", "mongo", "redis"] },
  core2: { at: 2, near: ["nginx", "mongo", "redis"] },
  mongo: { at: 3, near: ["core1", "core2"] },
  redis: { at: 3, near: ["core1", "core2"] },
};

const { lines, node, block } = wired(F, nodes, edges);

const base =
  slab(ec2, 0, EC2_H, { steps: 8, bevel: 0 }) +
  flat([ec2.x + 10, ec2.y + ec2.d - 10], Z1, "ec2 · 2 vcpu") +
  slab(pm2, Z1, PM2_H, { steps: 8, bevel: 0 }) +
  flat([pm2.x + 10, pm2.y + pm2.d - 9], Z2, "pm2 cluster") +
  // Dashed and flat on the floor: a grouping, not a machine the stores run on.
  `<path class="group" d="${k.planOutline(stores, 0, P)}"/>` +
  flat([stores.x + 10, stores.y + stores.d - 9], 0, "persistence");

const store = (id, { c: [x, y], r, h }, name) => ({
  at: [x, y, 0],
  svg: node(
    id,
    { x: x - r, y: y - r, w: 2 * r, d: 2 * r, r },
    0,
    h,
    drum(x, y, r, 0, h),
    flat([x + r + 8, y + 4], 0, name, "label"),
  ),
});

const parts = [
  {
    at: [...midOf(users), 0],
    svg: node(
      "users",
      users,
      0,
      3,
      card(users, 0),
      flat([users.x, users.y + users.d + 12], 0, "1000 users · k6", "label"),
    ),
  },
  { at: [...midOf(nginx), Z1], svg: block("nginx", nginx, Z1, H, "nginx") },
  { at: [...midOf(w1), Z2], svg: block("core1", w1, Z2, H, "api worker · core 1") },
  { at: [...midOf(w2), Z2], svg: block("core2", w2, Z2, H, "api worker · core 2") },
  store("mongo", mongo, "MongoDB Atlas"),
  store("redis", redis, "redis.io"),
];

const svg = doc({
  label:
    "Request path on a single 2-core EC2 box: users hit nginx, which proxies upstream to two Node.js API workers in PM2 cluster mode, one per core. The workers read and write through one persistence layer, made up of MongoDB Atlas and Redis, both hosted outside the box.",
  layers: [base, lines, painted(parts)],
}).replace(
  "</style>",
  `${motionStyle({ nodes, edges, loop: 6.4 })}  .pc .group { fill:none; stroke:var(--soft); stroke-width:.9; stroke-dasharray:3 4; }\n</style>`,
);

writeFileSync(OUT, scoped(svg, "stack"));
console.log("wrote", OUT, `${(svg.length / 1024).toFixed(1)} KB`);
