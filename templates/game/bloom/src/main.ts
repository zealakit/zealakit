import { initWindow, runGame } from "@bloomengine/engine";
import { renderFrame } from "./engine/renderer.js";
import { advanceGameState, createInitialState } from "./sim/game-state.js";

const WIDTH = 800;
const HEIGHT = 600;

let state = createInitialState(WIDTH, HEIGHT);

initWindow(WIDTH, HEIGHT, "bloom");
runGame((dt: number) => {
  state = advanceGameState(state, dt);
  renderFrame(state);
});
