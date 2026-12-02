import assert from "node:assert";
import {readFileSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {it} from "vitest";
import {forceLink, forceSimulation} from "d3-force";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const round4 = (value) => Math.round((value + Number.EPSILON) * 1e4) / 1e4;

function runSixManualTicks() {
  const peg = {x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0};
  const walker = {x: 70, y: 24, vx: 0, vy: 0};
  const rope = {source: peg, target: walker};

  const simulation = forceSimulation([peg, walker])
    .stop()
    .force("rope", forceLink([rope]).distance(24).strength(1));

  for (let step = 1; step <= 6; step += 1) {
    simulation.tick();
  }

  return {
    peg,
    walker,
    length: Math.hypot(walker.x - peg.x, walker.y - peg.y)
  };
}

it("locks the sixth-step peg-and-rope record from the library defaults", () => {
  const run = runSixManualTicks();

  assert.strictEqual(round4(run.peg.x), 0);
  assert.strictEqual(round4(run.peg.y), 0);
  assert.strictEqual(run.peg.vx, 0);
  assert.strictEqual(run.peg.vy, 0);

  assert.strictEqual(round4(run.walker.x), 22.2824);
  assert.strictEqual(round4(run.walker.y), 7.6397);
  assert.strictEqual(round4(run.length), 23.5557);

  // The right person stays on the original ray from (0, 0) through (70, 24).
  assert.ok(Math.abs(run.walker.x / run.walker.y - 70 / 24) < 1e-12);

  // Net radial travel is the initial 74.0000 minus the sixth-step length.
  assert.strictEqual(round4(74 - run.length), 50.4443);

  // The hypothetical point where the rope would reach exactly 24.
  const tautX = (24 / 74) * 70;
  const tautY = (24 / 74) * 24;
  assert.strictEqual(round4(tautX), 22.7027);
  assert.strictEqual(round4(tautY), 7.7838);
});

it("keeps fig.svg limited to the requested sixth-step marks and labels", () => {
  const svg = readFileSync(resolve(root, "fig.svg"), "utf8");

  for (const label of ["23.5557", "0、0", "22.2824、7.6397"]) {
    assert.ok(svg.includes(`>${label}</text>`), `missing visible label: ${label}`);
  }

  // The rope edge carries only the measured sixth-step length.
  assert.ok(!svg.includes("74.0000"));
  assert.ok(!svg.includes(">24</text>"));

  // One rope line plus the two arms of the nail cross.
  assert.strictEqual((svg.match(/<line\b/g) || []).length, 3);

  // Four circles: two start rings and two solid sixth-step people.
  assert.strictEqual((svg.match(/<circle\b/g) || []).length, 4);

  // Exactly the three requested visible text labels.
  assert.strictEqual((svg.match(/<text\b/g) || []).length, 3);
});
