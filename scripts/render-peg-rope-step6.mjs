import {mkdirSync, writeFileSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {forceLink, forceSimulation} from "../src/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const round4 = (value) => Math.round((value + Number.EPSILON) * 1e4) / 1e4;

// The recorded sixth-step coordinates. The full-precision engine run is only
// used to verify these four-decimal records; the drawing uses the record.
const RECORD = {
  peg: {x: 0, y: 0},
  start: {x: 70, y: 24},
  step6: {x: 22.2824, y: 7.6397},
  ropeLength: "23.5557",
  restLength: 24
};

function runSixSteps() {
  const peg = {x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0};
  const walker = {x: RECORD.start.x, y: RECORD.start.y, vx: 0, vy: 0};
  const rope = {source: peg, target: walker};

  // The timer is stopped. Six explicit ticks use the library defaults:
  // alpha cooling alphaDecay = 1 - 0.001^(1/300), velocityDecay = 0.6.
  const simulation = forceSimulation([peg, walker])
    .stop()
    .force("rope", forceLink([rope]).distance(RECORD.restLength).strength(1));

  const frames = [{
    step: 0,
    pegX: peg.x,
    pegY: peg.y,
    walkerX: walker.x,
    walkerY: walker.y,
    length: Math.hypot(walker.x - peg.x, walker.y - peg.y)
  }];

  for (let step = 1; step <= 6; step += 1) {
    simulation.tick();
    frames.push({
      step,
      pegX: peg.x,
      pegY: peg.y,
      walkerX: walker.x,
      walkerY: walker.y,
      length: Math.hypot(walker.x - peg.x, walker.y - peg.y)
    });
  }

  return {
    peg,
    walker,
    length: Math.hypot(walker.x - peg.x, walker.y - peg.y),
    frames
  };
}

function verifyRecord(run) {
  const actual = {
    pegX: round4(run.peg.x),
    pegY: round4(run.peg.y),
    pegVx: round4(run.peg.vx),
    pegVy: round4(run.peg.vy),
    walkerX: round4(run.walker.x),
    walkerY: round4(run.walker.y),
    length: round4(run.length)
  };
  const expected = {
    pegX: 0,
    pegY: 0,
    pegVx: 0,
    pegVy: 0,
    walkerX: RECORD.step6.x,
    walkerY: RECORD.step6.y,
    length: Number(RECORD.ropeLength)
  };

  for (const key of Object.keys(expected)) {
    if (actual[key] !== expected[key]) {
      throw new Error(`Six-step record mismatch for ${key}: ${actual[key]} !== ${expected[key]}`);
    }
  }

  // The recorded point remains on the departure ray (70, 24).
  const ratioStart = RECORD.start.x / RECORD.start.y;
  const ratioNow = RECORD.step6.x / RECORD.step6.y;
  if (Math.abs(ratioStart - ratioNow) > 2e-4) {
    throw new Error(`Step 6 left the departure ray: ${ratioNow} vs ${ratioStart}`);
  }
}

function svgText(x, y, content, attributes = {}) {
  const attrs = Object.entries(attributes)
    .map(([key, value]) => `${key}="${String(value).replaceAll('"', "&quot;")}"`)
    .join(" ");
  return `  <text x="${x.toFixed(2)}" y="${y.toFixed(2)}" ${attrs}>${content}</text>`;
}

function buildSvg() {
  const W = 940;
  const H = 470;
  const scale = 11;
  const originX = 112;
  const originY = 365;

  // Equal x/y scale; mathematical y points upward on the canvas.
  const X = (x) => originX + x * scale;
  const Y = (y) => originY - y * scale;

  const nail = {x: X(RECORD.peg.x), y: Y(RECORD.peg.y)};
  const now = {x: X(RECORD.step6.x), y: Y(RECORD.step6.y)};
  const departure = {x: X(RECORD.start.x), y: Y(RECORD.start.y)};

  const ropeDx = now.x - nail.x;
  const ropeDy = now.y - nail.y;
  const ropeScreenLength = Math.hypot(ropeDx, ropeDy);
  const normalX = -ropeDy / ropeScreenLength;
  const normalY = ropeDx / ropeScreenLength;
  const ropeLabel = {
    x: (nail.x + now.x) / 2 + normalX * 43,
    y: (nail.y + now.y) / 2 + normalY * 43
  };

  const fontFamily = '"Noto Sans CJK SC", "Noto Sans SC", "WenQuanYi Micro Hei", "Microsoft YaHei", "PingFang SC", "DejaVu Sans", sans-serif';
  const ink = "#171717";
  const ropeColor = "#5b4636";
  const startStroke = "#6b7280";
  const halo = {
    stroke: "#ffffff",
    "stroke-width": 5,
    "paint-order": "stroke",
    "stroke-linejoin": "round"
  };

  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">`,
    "  <title>第六步的钉子、两个人和长度 23.5557 的绳子</title>",
    "  <desc>钉子与左边的人固定在 0、0；右边的人在第六步位于 22.2824、7.6397；出发位置 70、24 用细线圆表示。</desc>",
    `  <rect width="${W}" height="${H}" fill="#ffffff"/>`,

    // The one current rope: nail/left point to the sixth-step right person.
    `  <line x1="${nail.x.toFixed(2)}" y1="${nail.y.toFixed(2)}" x2="${now.x.toFixed(2)}" y2="${now.y.toFixed(2)}" stroke="${ropeColor}" stroke-width="5" stroke-linecap="round"/>`,

    // Right departure marker: thin open circle at (70, 24).
    `  <circle cx="${departure.x.toFixed(2)}" cy="${departure.y.toFixed(2)}" r="19" fill="none" stroke="${startStroke}" stroke-width="1.8"/>`,

    // At (0, 0), draw the cross first so the solid circle's center sits on it.
    "  <g aria-label=\"钉子十字\">",
    `    <line x1="${(nail.x - 25).toFixed(2)}" y1="${nail.y.toFixed(2)}" x2="${(nail.x + 25).toFixed(2)}" y2="${nail.y.toFixed(2)}" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>`,
    `    <line x1="${nail.x.toFixed(2)}" y1="${(nail.y - 25).toFixed(2)}" x2="${nail.x.toFixed(2)}" y2="${(nail.y + 25).toFixed(2)}" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"/>`,
    "  </g>",

    // Left departure/start thin circle, coincident with the nail and solid person.
    `  <circle cx="${nail.x.toFixed(2)}" cy="${nail.y.toFixed(2)}" r="19" fill="none" stroke="${startStroke}" stroke-width="1.8"/>`,

    // Solid people at the sixth step.
    `  <circle cx="${nail.x.toFixed(2)}" cy="${nail.y.toFixed(2)}" r="16" fill="${ink}"/>`,
    `  <circle cx="${now.x.toFixed(2)}" cy="${now.y.toFixed(2)}" r="16" fill="${ink}"/>`,

    // Required labels only: rope length, nail coordinate, right current coordinate.
    svgText(ropeLabel.x, ropeLabel.y, RECORD.ropeLength, {
      "text-anchor": "middle",
      "dominant-baseline": "middle",
      "font-family": fontFamily,
      "font-size": 24,
      "font-weight": 700,
      fill: ink,
      ...halo
    }),
    svgText(nail.x, nail.y + 58, "0、0", {
      "text-anchor": "middle",
      "font-family": fontFamily,
      "font-size": 23,
      "font-weight": 600,
      fill: ink,
      ...halo
    }),
    svgText(now.x + 27, now.y + 35, "22.2824、7.6397", {
      "text-anchor": "start",
      "font-family": fontFamily,
      "font-size": 22,
      "font-weight": 600,
      fill: ink,
      ...halo
    }),
    "</svg>"
  ];

  return parts.join("\n") + "\n";
}

const run = runSixSteps();
verifyRecord(run);
const svg = buildSvg();

for (const output of [
  resolve(root, "fig.svg"),
  resolve(root, "img/peg-hold-step6.svg")
]) {
  mkdirSync(dirname(output), {recursive: true});
  writeFileSync(output, svg, "utf8");
  console.log(`wrote ${output.replace(root + "/", "")}`);
}

console.log("verified six-step record:", {
  peg: [run.peg.x.toFixed(4), run.peg.y.toFixed(4)],
  walker: [run.walker.x.toFixed(4), run.walker.y.toFixed(4)],
  length: run.length.toFixed(4)
});
