// "Down-scaling the application" in the scaling post: a flat timeline of both
// cores. The same request needs three turns on a core. With three processes per
// core it waits between them; with fewer processes the turns run back to back.
//
// Build: node scripts/diagrams/scaling-processes.mjs
// Writes: src/content/writings/images/scaling-processes.svg

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../../src/content/writings/images/scaling-processes.svg");

const WIDTH = 800;
const HEIGHT = 440;
const LEFT = 104;
const TURNS = 8;
const GAP = 5;
const W = 78;
const H = 42;
const STEP = W + GAP;
const LOOP = 8; // seconds for one pass over the timeline, pause included

// `run` is who has the core on each turn, `own` the turns that serve the request.
const charts = [
  {
    y: 34,
    title: "before · 6 processes",
    own: [0, 3, 6],
    cores: [
      ["api 1", "api 3", "BullMQ 1", "api 1", "api 3", "BullMQ 1", "api 1", "api 3"],
      ["api 2", "api 4", "BullMQ 2", "api 2", "api 4", "BullMQ 2", "api 2", "api 4"],
    ],
  },
  {
    y: 230,
    title: "after · 3 processes",
    own: [0, 1, 2],
    cores: [
      Array(TURNS).fill("api 1"),
      ["api 2", "api 2", "api 2", "BullMQ", "api 2", "api 2", "api 2", "BullMQ"],
    ],
  },
];

const text = (x, y, cls, value, anchor = "start") =>
  `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${value}</text>`;

const chart = ({ y, title, own, cores }) => {
  const top = y + 44;
  const rows = cores
    .map((run, n) => {
      const ry = top + n * (H + GAP);
      const turns = run.map((who, i) => {
        const x = LEFT + i * STEP;
        const mine = own.includes(i) ? "mine" : "other";
        return `<g class="${mine}"><rect x="${x}" y="${ry}" width="${W}" height="${H}" rx="4"/>${text(x + W / 2, ry + H / 2 + 5, "", who, "middle")}</g>`;
      });
      return text(LEFT - 16, ry + H / 2 + 5, "soft", `core ${n + 1}`, "end") + turns.join("");
    })
    .join("");
  const bottom = top + 2 * H + GAP;
  const end = LEFT + (own.at(-1) + 1) * STEP - GAP / 2;
  return (
    text(LEFT, y + 4, "ink", title) +
    rows +
    `<path class="end" d="M${end} ${top - 8}V${bottom + 8}"/>` +
    text(end, bottom + 25, "ink", "request done", "middle") +
    `<path class="now" d="M${LEFT} ${top - 5}V${bottom + 5}"/>`
  );
};

const travel = TURNS * STEP - GAP;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="turns" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Two CPU cores over time, before and after down-scaling. The same request needs three turns on a core. Before, with six processes, three share each core, so its turns are spread out and it is done after the seventh. After, with three processes, its turns run back to back and it is done after the third.">
<style>
  .turns { display:block; width:100%; height:auto; background:#161616; }
  .turns text { font:500 14.5px/1 "Host Grotesk", ui-sans-serif, system-ui, sans-serif; fill:#8f8f94; }
  .turns .ink { fill:#ededed; }
  .turns rect { fill:none; stroke:#3e3e3e; }
  .turns .mine rect { fill:#ededed; stroke:#ededed; }
  .turns .mine text { fill:#161616; }
  .turns .end { stroke:#ededed; stroke-width:1.5; stroke-linecap:round; }
  .turns .now { stroke:#8f8f94; stroke-width:1; opacity:0; }
  @media (prefers-reduced-motion:no-preference) {
    .turns .now { animation:turns-now ${LOOP}s linear infinite; }
  }
  @keyframes turns-now { 0% { transform:none; opacity:0; } 3% { opacity:1; } 80% { transform:translateX(${travel}px); opacity:1; } 84%, 100% { transform:translateX(${travel}px); opacity:0; } }
</style>
${charts.map(chart).join("\n")}
${text(LEFT, HEIGHT - 22, "soft", "time →")}
</svg>
`;

writeFileSync(OUT, svg);
console.log("wrote", OUT, `${(svg.length / 1024).toFixed(1)} KB`);
