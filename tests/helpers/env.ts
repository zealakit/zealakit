import fs from "node:fs";
import os from "node:os";
import path from "node:path";

let cachedIsolatedHome: string | undefined;

function getIsolatedHome(): string {
  if (!cachedIsolatedHome) {
    cachedIsolatedHome = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-test-home-"));
    fs.mkdirSync(path.join(cachedIsolatedHome, ".config"), { recursive: true });
    process.once("exit", () => {
      try {
        if (cachedIsolatedHome) fs.rmSync(cachedIsolatedHome, { recursive: true, force: true });
      } catch {
        // Ignore cleanup failures at process exit.
      }
    });
  }
  return cachedIsolatedHome;
}

function hermeticBaseEnv(overrides: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const {
    FORCE_COLOR: _forceColor,
    NO_COLOR: _noColor,
    ZEALAKIT_CONFIG_DIR: _configDir,
    ...env
  } = process.env;
  const home = overrides.HOME ?? getIsolatedHome();
  const xdgConfigHome = overrides.XDG_CONFIG_HOME ?? path.join(home, ".config");
  return {
    ...env,
    HOME: home,
    XDG_CONFIG_HOME: xdgConfigHome,
    ...overrides,
  };
}

/** Environment for CLI subprocesses whose stderr must stay empty. */
export function noColorEnv(overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return { ...hermeticBaseEnv(overrides), NO_COLOR: "1" };
}

/** Environment that forces ANSI output without the NO_COLOR/FORCE_COLOR conflict. */
export function forceColorEnv(overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return { ...hermeticBaseEnv(overrides), FORCE_COLOR: "1" };
}
