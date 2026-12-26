// Kimchi Premium ETL pipeline as an isometric line figure.
// Three rows, folded so the whole thing stays compact: ingestion at the back,
// processing running back the other way, delivery in front.
//
// Build: node scripts/diagrams/kimchipremium.mjs
// Writes: src/assets/images/kimchipremium/pipeline-diagram.svg

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { figure, k } from "./lib.mjs";
import { motionStyle, wired } from "./motion.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../../src/assets/images/kimchipremium/pipeline-diagram.svg");

const COL = 112; // from one column to the next
const ROW = 122;
const W = 68;
const D = 46;
const H = 28;
const TIER = 20; // height of each half of a two-part block

const plan = (col, row, w = W, d = D) => ({
  x: col * COL + (W - w) / 2,
  y: row * ROW + (D - d) / 2,
  w,
  d,
  r: 4,
});

const news = plan(1, 0, 50, 46);
const scraper = plan(2, 0);
const webhook = plan(2, 1);
const queue = plan(1, 1, 50, 46);
const gemini = plan(0, 1);
const telegram = plan(0, 2);
const sanity = plan(1, 2);

const F = figure({
  width: 960,
  height: 440,
  extremes: [
    ...[scraper, webhook, telegram, sanity].flatMap((b) => k.boxCorners(b, 0, H)),
    ...k.boxCorners(gemini, 0, 2 * TIER),
    ...k.boxCorners(news, 0, 34),
  ],
  pad: 26,
  azimuth: 45,
});
const { P, at, slab, doc } = F;

const cx = (b) => b.x + b.w / 2;
const cy = (b) => b.y + b.d / 2;
const east = (b) => b.x + b.w;
const south = (b) => b.y + b.d;

const AISLE = south(gemini) + 24; // where the line to sanity turns

const edges = [
  {
    from: "news",
    to: "scraper",
    at: 0,
    path: [
      [east(news), cy(news)],
      [scraper.x, cy(news)],
    ],
  },
  {
    from: "scraper",
    to: "webhook",
    at: 1,
    path: [
      [cx(scraper), south(scraper)],
      [cx(scraper), webhook.y],
    ],
  },
  {
    from: "webhook",
    to: "queue",
    at: 2,
    path: [
      [webhook.x, cy(webhook)],
      [east(queue), cy(webhook)],
    ],
  },
  {
    from: "queue",
    to: "summarize",
    at: 3,
    path: [
      [queue.x, cy(queue)],
      [east(gemini), cy(queue)],
    ],
  },
  {
    from: "translate",
    to: "telegram",
    at: 5,
    path: [
      [cx(gemini) - 12, south(gemini)],
      [cx(gemini) - 12, telegram.y],
    ],
  },
  {
    from: "translate",
    to: "sanity",
    at: 5,
    path: [
      [cx(gemini) + 12, south(gemini)],
      [cx(gemini) + 12, AISLE],
      [cx(sanity), AISLE],
      [cx(sanity), sanity.y],
    ],
  },
];

// One job runs both passes, so summarize and translate light up together.
const nodes = {
  news: { at: 0, near: ["scraper"] },
  scraper: { at: 1, near: ["cron", "news", "webhook"] },
  cron: { at: 0, near: ["scraper"] },
  webhook: { at: 2, near: ["scraper", "queue"] },
  queue: { at: 3, near: ["webhook", "summarize", "translate"] },
  summarize: { at: 4, near: ["queue", "translate"] },
  translate: { at: 5, near: ["summarize", "telegram", "sanity"] },
  telegram: { at: 6, near: ["summarize", "translate"] },
  sanity: { at: 6, near: ["summarize", "translate"] },
};

const f1 = (n) => n.toFixed(1);
const { lines, node, block, floorLabel } = wired(F, nodes, edges);

// News: a flat pile of papers, the top one with a headline, columns and a photo.
const papers = (id, base, count, text) => {
  const thick = 3.4;
  const pitch = 7;
  const sheet = (i) => {
    const shift = [0, 2.4, -1.6, 1.8, 0][i % 5];
    return { ...base, x: base.x + shift, y: base.y - shift * 0.7, r: 1.5 };
  };
  const leaves = Array.from({ length: count }, (_, i) => {
    const s = sheet(i);
    let art = slab(s, i * pitch, thick, { steps: 3, bevel: 0 });
    if (i === count - 1) {
      const z = i * pitch + thick;
      const rule = (x0, x1, y, cls = "rule") =>
        `<path class="${cls}" d="${k.lineOnTop([s.x + x0, s.y + y], [s.x + x1, s.y + y], z, P)}"/>`;
      const photo = [
        [7, 21],
        [24, 21],
        [24, 37],
        [7, 37],
        [7, 21],
      ].map(([x, y]) => at([s.x + x, s.y + y, z]));
      art += rule(7, s.w - 7, 9, "crease") + rule(7, s.w - 16, 14);
      art += `<path class="band" d="M${photo.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L")}Z"/>`;
      art += [21, 26.3, 31.7, 37].map((y, n) => rule(29, s.w - (n === 3 ? 14 : 7), y)).join("");
    }
    return `<g class="leaf" style="--k:${i}">${art}</g>`;
  });
  return node(id, base, 0, count * pitch, leaves.join(""), floorLabel(base, text));
};

// Queue: job cards standing in line, the next one to run at the front.
const line = (id, base, count, text) => {
  const thick = 3;
  const pitch = (base.w - thick) / (count - 1);
  const cards = Array.from({ length: count }, (_, i) => {
    const card = { x: base.x + i * pitch, y: base.y, w: thick, d: base.d, r: 1 };
    return `<g class="leaf" style="--k:${i}">${slab(card, 0, 30, { steps: 3, bevel: 0 })}</g>`;
  });
  return node(id, base, 0, 30, cards.join(""), floorLabel(base, text));
};

// Back row to front row, left to right: nothing here overlaps out of order.
const parts = [
  papers("news", news, 5, "news sources"),
  block("scraper", scraper, 0, TIER + 4, "scraper", { mark: false }),
  block("cron", { ...plan(2, 0, 44, 30) }, TIER + 4, 13, "cron", { mark: false }),
  block("summarize", gemini, 0, TIER, "summarize", { mark: false }),
  block("translate", gemini, TIER, TIER, "translate to kr"),
  line("queue", queue, 6, "bullmq queue"),
  block("webhook", webhook, 0, H, "webhook"),
  block("telegram", telegram, 0, H, "telegram"),
  block("sanity", sanity, 0, H, "sanity cms"),
].join("");

const svg = doc({
  label:
    "Kimchi Premium ETL pipeline in three stages. Ingestion: a cron job triggers a scraper that pulls headlines from news sources. Processing: a webhook enqueues one BullMQ job per headline, an LLM summarizes it and a second pass translates it to Korean. Delivery: the Korean version goes to Telegram and both languages go to Sanity CMS.",
  layers: [lines, parts],
}).replace(
  "</style>",
  `${motionStyle({ nodes, edges, loop: 6.6 })}  figure .pc .n-queue { --fan:0px; }\n</style>`,
);

writeFileSync(OUT, svg);
console.log("wrote", OUT, `${(svg.length / 1024).toFixed(1)} KB`);
