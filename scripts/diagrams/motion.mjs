// Pulse and hover behaviour for the line figures, and the parts it needs.
// nodes: { id: { at, near } }. `at` is the step the pulse reaches the part,
// `near` the parts that stay bright while it is hovered.
// edges: [{ from, to, at, path }] in the order they are drawn (.e0, .e1, …).
// `path` lies on the floor, unless a point gives its own height. `from` and `to`
// can list several parts that share the line. `back` is the step an answer returns on the line.

import { k } from "./lib.mjs";

const f1 = (n) => n.toFixed(1);

export function wired({ P, at, cube, flat }, nodes, edges) {
  const lines = edges
    .map(({ path, at: step, back }, i) => {
      const pts = path.map(([x, y, z = 0]) => at([x, y, z]));
      const line = (points) => `M${points.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L")}`;
      const pulse = (step, d) =>
        `<path class="pulse" pathLength="1" style="--at:${step}" d="${d}"/>`;
      const d = line(pts);
      const dots = [pts[0], pts.at(-1)]
        .map((p) => `<circle class="dot" cx="${f1(p[0])}" cy="${f1(p[1])}" r="2"/>`)
        .join("");
      return `<path class="rail e${i}" d="${d}"/><path class="flow" d="${d}"/>${pulse(step, d)}${back === undefined ? "" : pulse(back, line([...pts].reverse()))}${dots}`;
    })
    .join("");

  // The part itself, plus an outline that holds the pointer while it is lifted.
  const node = (id, base, z, h, art, floor = "") =>
    `<g class="node n-${id}" style="--at:${nodes[id].at}"><g class="body">${art}</g>${floor}<path class="hit" d="${k.slabOf(base, z, h, P, 6, 0).fill}"/></g>`;

  const block = (id, base, z, h, text, opts) => node(id, base, z, h, cube(base, z, h, text, opts));

  // A name written on the floor in front of a part.
  const floorLabel = (base, text) => flat([base.x - 2, base.y + base.d + 11], 0, text, "label");

  return { lines, node, block, floorLabel };
}

export function motionStyle({ nodes, edges, loop, step = 0.6, lift = 5, hop = 5 }) {
  const pc = (s) => `${((s / loop) * 100).toFixed(1)}%`;
  const hover = Object.entries(nodes)
    .map(([id, { near }]) => {
      const lines = edges.flatMap((e, i) => ([e.from, e.to].flat().includes(id) ? [`.e${i}`] : []));
      const keep = [id, ...near].map((n) => `.n-${n}`).join(", ");
      return `${lines.length ? `  figure .pc:has(.n-${id}:hover) :is(${lines.join(", ")}) { stroke:var(--ink); }\n` : ""}  figure .pc:has(.n-${id}:hover) .node:not(${keep}) { --edge:#5c5c60; --text:#5c5c60; --wake:#5c5c60; }`;
    })
    .join("\n");

  return `
  /* Motion. A pulse runs along the lines in the order the work really happens
     and wakes each part as it arrives; --at is the step it arrives on.
     Hovering a part lifts it and lights the lines it uses. */
  .pc { --ink:#ededed; --soft:#8f8f94; --faint:#3e3e3e; --paper:#161616; }
  .pc { --loop:${loop}s; --step:${step}s; --lift:-${lift}px; display:block; width:100%; height:auto; }
  .pc .node .edge, .pc .node .crease { stroke:var(--edge, var(--ink)); }
  .pc .node .label { fill:var(--text, var(--soft)); }
  .pc .node :is(.edge, .crease), .pc .label, .pc .rail { transition:stroke 200ms ease, fill 200ms ease; }
  .pc .body, .pc .leaf { transition:transform 320ms cubic-bezier(.2,.8,.2,1); }
  .pc .hit { fill:none; pointer-events:all; }
  .pc .pulse { fill:none; stroke:#fff; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; stroke-dasharray:.2 2; stroke-dashoffset:.2; opacity:0; }
  @media (hover:hover) {
  figure .pc .node:hover { --text:#fff; }
  figure .pc .node:hover .body { transform:translateY(var(--lift)); }
  figure .pc .node:hover .leaf { transform:translateY(calc((var(--k) - 2) * var(--fan, -1.4px))); }
${hover}
  }
  @media (prefers-reduced-motion:reduce) { .pc .body, .pc .leaf { transition:none; } }
  @media (prefers-reduced-motion:no-preference) {
    .pc .pulse { animation:pc-pulse var(--loop) linear calc(var(--at) * var(--step)) infinite backwards; }
    .pc .node .label, .pc .node .grille { animation:pc-wake var(--loop) ease-out calc(var(--at) * var(--step)) infinite backwards; }
    .pc .node:hover .label { animation:none; }
    .pc .node .leaf { animation:pc-hop var(--loop) cubic-bezier(.3,.7,.3,1) calc(var(--at) * var(--step) + var(--k) * 60ms) infinite backwards; }
    .pc .node:hover .leaf { animation:none; }
  }
  @keyframes pc-pulse { 0% { stroke-dashoffset:.2; opacity:1; } ${pc(step)} { stroke-dashoffset:-1; opacity:1; } ${pc(step + 0.01)}, 100% { stroke-dashoffset:-1; opacity:0; } }
  @keyframes pc-wake { ${pc(0.12)}, ${pc(0.7)} { fill:var(--wake, #fff); } ${pc(1.5)} { fill:var(--text, var(--soft)); } }
  @keyframes pc-hop { ${pc(0.16)} { transform:translateY(-${hop}px); } ${pc(0.5)}, 100% { transform:none; } }
`;
}
