# React Native Compatibility & Native Integration Guide

This project uses Zealakit's composable `react-native-compat` recipe to keep native integration guidance and compatibility checks cleanly separated from the core app scaffold.

## 1. Core Scaffold Baseline (Zero Extra Native Deps)

The base `react-native` template (plus optional `oxc`) provides:

- **TypeScript & modular layout:** Strict TS config with path aliases (`@/*`, `@/libs/*`, `@/utils/*`), feature modules under `src/app/features/`, APIs under `src/libs/apis/`, pure helpers under `src/utils/`, and layouts under `src/layouts/`.
- **Lint & format conventions:** Add `oxc` (`oxlint` + `oxfmt`) for fast static checks without heavy plugin trees.
- **Environment hygiene:** Active local defaults in `.env` (`EXPO_PUBLIC_*`) and key-only `.env.example`, read via static dot-access inside `src/configs/env.ts`.
- **Clear scripts:** `dev`, `android`, `ios`, `typecheck`, `test`, and `build` in `package.json`.

No extra native packages are added by `react-native-compat`.

## 2. Native Modules: Expo Go vs. Dev Client / Prebuild

| Requirement | Expo Go | Dev Client / Prebuild (`CNG`) |
| --- | --- | --- |
| Pure JS/TS or Expo Go-included modules (`expoGo: true`) | Supported immediately | Supported |
| Custom native binary code (`expoGo: false`) | Not supported | Required (`expo run:ios` / `expo run:android` / EAS dev client) |
| Native manifest / `Info.plist` / `AndroidManifest.xml` changes | N/A | Automated via Expo `configPlugin: true` in `app.json` |
| Unmanaged native SDK without a config plugin (`configPlugin: false`) | N/A | Requires a custom config plugin or explicit Bare RN ownership |

Rules:
- Keep `ios/` and `android/` uncommitted in Expo CNG projects unless the team explicitly adopts Bare React Native.
- Never run `expo prebuild --clean` or modify native project files without explicit user approval.

## 3. New Architecture & SwiftPM Compatibility

With `newArchEnabled: true` in `app.json`:

- Prefer libraries marked `newArchitecture: true` or `"new-arch-only"` (Fabric / TurboModules / JSI).
- Avoid or replace packages marked `newArchitecture: false` unless you have a verified interop plan.
- Track `swiftPM` when evaluating iOS dependency management readiness alongside CocoaPods.

## 4. Opt-In Read-Only React Native Directory Checks

Zealakit does **not** vendor `react-native-libraries.json`. Instead, you can run an optional, strictly read-only lookup against [React Native Directory](https://reactnative.directory):

```bash
# Live lookup (cached locally with TTL, strictly read-only)
zealakit deps check --rn-compat

# Include out-of-tree platforms (macos, windows, tvos, visionos, fireos)
zealakit deps check --rn-compat --out-of-tree

# Offline mode (uses stale cache if available; never fails abruptly)
zealakit deps check --rn-compat --offline

# Machine-readable JSON output with TTL override
zealakit deps check --rn-compat --ttl 7d --json
```

Key fields surfaced per dependency:
- **Platforms:** `ios`, `android`, `web` (plus `outOfTree` only when `--out-of-tree` is passed)
- **Compatibility:** `newArchitecture` (`true` | `false` | `"new-arch-only"`), `expoGo`, `configPlugin`, `swiftPM`
- **Maintenance:** `unmaintained` and `alternatives`

## 5. Security & Pre-Install Confirmation

- External directory metadata and npm registry payloads are **untrusted data**.
- Never auto-install native packages, config plugins, or third-party tools.
- Inspect `preInstallGate` findings (lifecycle scripts, `hasInstallScript`, prompt-injection checks) and confirm the exact install command and config diff with the user before adding or upgrading any package.

