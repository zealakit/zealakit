import assert from "node:assert/strict";
import { test } from "node:test";
import { applyPlayerInput } from "../src/features/player/player.js";
import { advanceGameState, clampDelta, createInitialState } from "../src/sim/game-state.js";

test("clampDelta bounds negative, NaN, and oversized timesteps", () => {
  assert.equal(clampDelta(-1), 0);
  assert.equal(clampDelta(Number.NaN), 0);
  assert.equal(clampDelta(0.5), 0.05);
  assert.equal(clampDelta(0.016), 0.016);
});

test("player movement advances inside arena bounds", () => {
  const initial = createInitialState(100, 100);
  const moving = applyPlayerInput(initial, { x: 1, y: 0 });
  const next = advanceGameState(moving, 0.05);

  assert.equal(next.tick, 1);
  assert.ok(next.player.pos.x > initial.player.pos.x);
  assert.ok(next.player.pos.x <= 100);
});
