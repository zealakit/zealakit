import { Colors, clearBackground, drawRect, drawText } from "@bloomengine/engine";
import type { GameState } from "../sim/game-state.js";

export function renderFrame(state: GameState): void {
  clearBackground(Colors.Black);
  drawRect(Math.round(state.player.pos.x) - 12, Math.round(state.player.pos.y) - 12, 24, 24, Colors.White);
  drawText(`Tick: ${state.tick}`, 16, 16, 18, Colors.White);
}
