import { Colors, clearBackground, drawRect, drawText } from "@bloomengine/engine";
import type { L10nRuntime } from "../core/l10n/index.js";
import type { GameState } from "../sim/game-state.js";

export function renderFrame(state: GameState, l10n?: L10nRuntime): void {
  clearBackground(Colors.Black);
  drawRect(
    Math.round(state.player.pos.x) - 12,
    Math.round(state.player.pos.y) - 12,
    24,
    24,
    Colors.White,
  );
  const label = l10n ? l10n.tn("field.tick", state.tick) : `Tick: ${state.tick}`;
  const size = l10n ? Math.max(1, Math.round(18 * l10n.getFontSpec().sizeScale)) : 18;
  drawText(label, 16, 16, size, Colors.White);
}
