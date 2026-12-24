export type Vec2 = {
  x: number;
  y: number;
};

export type GameState = {
  tick: number;
  elapsedSec: number;
  player: {
    pos: Vec2;
    vel: Vec2;
    speed: number;
  };
  arena: {
    width: number;
    height: number;
  };
};

export const MAX_STEP_SEC = 0.05;

export function createInitialState(width = 800, height = 600): GameState {
  return {
    tick: 0,
    elapsedSec: 0,
    player: {
      pos: { x: width / 2, y: height / 2 },
      vel: { x: 0, y: 0 },
      speed: 240,
    },
    arena: { width, height },
  };
}

export function clampDelta(dt: number): number {
  if (!Number.isFinite(dt) || dt <= 0) return 0;
  return Math.min(dt, MAX_STEP_SEC);
}

export function advanceGameState(state: GameState, dt: number): GameState {
  const step = clampDelta(dt);
  const nextX = Math.max(0, Math.min(state.arena.width, state.player.pos.x + state.player.vel.x * step));
  const nextY = Math.max(0, Math.min(state.arena.height, state.player.pos.y + state.player.vel.y * step));

  return {
    ...state,
    tick: state.tick + 1,
    elapsedSec: state.elapsedSec + step,
    player: {
      ...state.player,
      pos: { x: nextX, y: nextY },
    },
  };
}
