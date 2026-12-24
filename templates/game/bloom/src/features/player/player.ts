import type { GameState, Vec2 } from "../../sim/game-state.js";

export function normalizeMoveInput(input: Vec2): Vec2 {
  const mag = Math.hypot(input.x, input.y);
  if (mag === 0) return { x: 0, y: 0 };
  return { x: input.x / mag, y: input.y / mag };
}

export function applyPlayerInput(state: GameState, input: Vec2): GameState {
  const dir = normalizeMoveInput(input);
  return {
    ...state,
    player: {
      ...state.player,
      vel: {
        x: dir.x * state.player.speed,
        y: dir.y * state.player.speed,
      },
    },
  };
}
