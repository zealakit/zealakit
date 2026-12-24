export type ProcessTrustTier = "trusted" | "untrusted";

export type BuildChildEnvOptions = {
  /** Explicit variable names opted in by the user (CLI `--allow-env` or user config). */
  allowExtraEnv?: readonly string[];
  /** Explicit overrides injected after filtering (e.g., isolated HOME/TMPDIR). */
  overrides?: Readonly<Record<string, string>>;
  /** Override `process.platform` for deterministic unit tests. */
  platform?: NodeJS.Platform;
};

const POSIX_BASE_KEYS = new Set([
  "PATH",
  "HOME",
  "TMPDIR",
  "TMP",
  "TEMP",
  "LANG",
  "TERM",
  "TZ",
  "SHELL",
  "USER",
  "LOGNAME",
  "XDG_CACHE_HOME",
  "XDG_CONFIG_HOME",
  "XDG_DATA_HOME",
]);

const WINDOWS_BASE_KEYS_UPPER = new Set([
  "PATH",
  "SYSTEMROOT",
  "WINDIR",
  "COMSPEC",
  "PATHEXT",
  "TEMP",
  "TMP",
  "USERPROFILE",
  "HOMEDRIVE",
  "HOMEPATH",
  "APPDATA",
  "LOCALAPPDATA",
  "PROGRAMDATA",
  "NUMBER_OF_PROCESSORS",
  "OS",
  "PROCESSOR_ARCHITECTURE",
]);

const PROXY_KEYS_UPPER = new Set(["HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY", "ALL_PROXY"]);

const TRUSTED_TOOLCHAIN_KEYS_UPPER = new Set([
  "RUSTUP_HOME",
  "CARGO_HOME",
  "RUSTC",
  "RUSTFLAGS",
  "GOPATH",
  "GOMODCACHE",
  "GOCACHE",
  "GOROOT",
  "GOPROXY",
  "GOPRIVATE",
  "GONOSUMDB",
  "UV_CACHE_DIR",
  "UV_PYTHON_INSTALL_DIR",
  "VIRTUAL_ENV",
  "PIP_INDEX_URL",
  "PIP_EXTRA_INDEX_URL",
  "PIP_CERT",
  "COREPACK_HOME",
  "PNPM_HOME",
  "NODE_OPTIONS",
  "NODE_EXTRA_CA_CERTS",
  "SSL_CERT_FILE",
  "SSL_CERT_DIR",
]);

/**
 * Construct a fail-closed child-process environment using trust-tiered allowlists.
 * Case-insensitive on `win32` (preserving original key casing); exact on POSIX.
 */
export function buildChildEnv(
  tier: ProcessTrustTier,
  baseEnv: NodeJS.ProcessEnv = process.env,
  options: BuildChildEnvOptions = {},
): NodeJS.ProcessEnv {
  const platform = options.platform ?? process.platform;
  const isWindows = platform === "win32";
  const extraSet = new Set(
    (options.allowExtraEnv ?? []).map((k) => (isWindows ? k.toUpperCase() : k)),
  );

  const result: NodeJS.ProcessEnv = {};

  for (const [key, value] of Object.entries(baseEnv)) {
    if (value === undefined) continue;
    const upper = key.toUpperCase();

    const inBase = isWindows
      ? WINDOWS_BASE_KEYS_UPPER.has(upper)
      : POSIX_BASE_KEYS.has(key) || key.startsWith("LC_");

    const isNoProxy = upper === "NO_PROXY";
    const hasEmbeddedUrlCredentials = /:\/\/[^/@]+@/.test(value);
    const hasProxyCredentials = hasEmbeddedUrlCredentials || (!isNoProxy && value.includes("@"));
    const inProxy =
      !hasProxyCredentials &&
      (isWindows
        ? PROXY_KEYS_UPPER.has(upper)
        : PROXY_KEYS_UPPER.has(upper) && (key === upper || key === key.toLowerCase()));

    const hasToolchainCredentials =
      ((upper === "PIP_INDEX_URL" || upper === "PIP_EXTRA_INDEX_URL" || upper === "GOPROXY") &&
        hasEmbeddedUrlCredentials) ||
      (upper.startsWith("NPM_CONFIG_") &&
        (upper.includes("PROXY") ? hasProxyCredentials : hasEmbeddedUrlCredentials));

    const inTrustedToolchain =
      tier === "trusted" &&
      !hasToolchainCredentials &&
      (TRUSTED_TOOLCHAIN_KEYS_UPPER.has(upper) ||
        (upper.startsWith("NPM_CONFIG_") && !/(AUTH|TOKEN|PASSWORD|SECRET|KEY)/i.test(upper)));

    const inExtra = isWindows ? extraSet.has(upper) : extraSet.has(key);

    if (inBase || inProxy || inTrustedToolchain || inExtra) {
      result[key] = value;
    }
  }

  if (options.overrides) {
    for (const [key, value] of Object.entries(options.overrides)) {
      if (isWindows) {
        const upperKey = key.toUpperCase();
        for (const existingKey of Object.keys(result)) {
          if (existingKey.toUpperCase() === upperKey && existingKey !== key) {
            delete result[existingKey];
          }
        }
      }
      result[key] = value;
    }
  }

  return result;
}
