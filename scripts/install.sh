#!/usr/bin/env sh
set -eu

main() {
  DRY_RUN=0
  YES=0
  WITH_CODING=0
  WITH_UXUI=0
  WITH_MULTIMEDIA=0
  WITH_3D=0
  WITH_PLUGIN=0

  for arg in "$@"; do
    case "$arg" in
      --dry-run) DRY_RUN=1 ;;
      --yes) YES=1 ;;
      --with-coding) WITH_CODING=1 ;;
      --with-uxui) WITH_UXUI=1 ;;
      --with-multimedia) WITH_MULTIMEDIA=1 ;;
      --with-3d) WITH_3D=1 ;;
      --with-plugin) WITH_PLUGIN=1 ;;
      --help|-h)
        cat <<'EOF'
Usage: sh install.sh [options]

Auditable release-pinned installer for Zealakit Analytic Core and optional satellites.
Verify SHA256SUMS before running: sha256sum -c SHA256SUMS --ignore-missing

Options:
  --dry-run          Print detected runtime, harnesses, and planned commands without mutating
  --yes              Non-interactive core install only (satellites require explicit --with-*)
  --with-coding      Include @zealakit/pack-coding
  --with-uxui        Include @zealakit/pack-uxui
  --with-multimedia  Include @zealakit/pack-multimedia [Deferred Post-MVP]
  --with-3d          Include @zealakit/pack-3d [Deferred Post-MVP]
  --with-plugin      Configure thin plugin guidance for detected harnesses after confirmation
  --help, -h         Show this help message
EOF
        exit 0
        ;;
      *)
        printf 'Unknown option: %s\n' "$arg" >&2
        exit 2
        ;;
    esac
  done

  if ! command -v node >/dev/null 2>&1; then
    printf 'Error: Node.js (>=22.12.0) is required.\n' >&2
    exit 1
  fi

  NODE_VER="$(node -v)"
  PM=""
  if command -v pnpm >/dev/null 2>&1; then
    PM="pnpm"
  elif command -v npm >/dev/null 2>&1; then
    PM="npm"
  else
    printf 'Error: npm or pnpm is required.\n' >&2
    exit 1
  fi

  INSTALL_CMD="npm i -g"
  if [ "$PM" = "pnpm" ]; then
    INSTALL_CMD="pnpm add -g"
  fi

  HARNESSES=""
  if command -v claude >/dev/null 2>&1 || [ -d "${HOME:-}/.claude" ]; then
    HARNESSES="${HARNESSES} claude-code"
  fi
  if command -v gemini >/dev/null 2>&1 || [ -d "${HOME:-}/.gemini" ]; then
    HARNESSES="${HARNESSES} gemini"
  fi
  if command -v grok >/dev/null 2>&1 || [ -d "${HOME:-}/.grok" ]; then
    HARNESSES="${HARNESSES} grok"
  fi
  if command -v dsh >/dev/null 2>&1 || [ -d "${HOME:-}/.dsh" ] || [ -d "${HOME:-}/.deepseek" ]; then
    HARNESSES="${HARNESSES} deepseek"
  fi
  HARNESSES="${HARNESSES# }"

  PKGS="zealakit"
  [ "$WITH_CODING" -eq 1 ] && PKGS="${PKGS} @zealakit/pack-coding"
  [ "$WITH_UXUI" -eq 1 ] && PKGS="${PKGS} @zealakit/pack-uxui"
  [ "$WITH_MULTIMEDIA" -eq 1 ] && PKGS="${PKGS} @zealakit/pack-multimedia"
  [ "$WITH_3D" -eq 1 ] && PKGS="${PKGS} @zealakit/pack-3d"

  if [ "$DRY_RUN" -eq 1 ]; then
    printf '[dry-run] Node: %s | Package manager: %s\n' "$NODE_VER" "$PM"
    printf '[dry-run] Detected harnesses: %s\n' "${HARNESSES:-none}"
    printf '[dry-run] Would run: %s %s\n' "$INSTALL_CMD" "$PKGS"
    if [ "$WITH_PLUGIN" -eq 1 ]; then
      printf '[dry-run] Would configure thin plugin guidance for: %s\n' "${HARNESSES:-none}"
    fi
    exit 0
  fi

  if [ "$YES" -eq 0 ] && [ -t 0 ]; then
    printf 'Install %s using "%s"? [y/N] ' "$PKGS" "$INSTALL_CMD"
    read -r ANS || ANS=""
    case "$ANS" in
      y|Y|yes|YES) ;;
      *)
        printf 'Aborted.\n'
        exit 0
        ;;
    esac
  fi

  # shellcheck disable=SC2086
  $INSTALL_CMD $PKGS

  printf '\n[Zealakit] Setup summary:\n'
  printf '  Packages: %s\n' "$PKGS"
  printf '  Detected harnesses: %s\n' "${HARNESSES:-none}"
  printf '  Next: zealakit --help\n'
  case " ${HARNESSES} " in
    *" claude-code "*) printf '  Claude Code: run /reload-plugins after installing plugins/claude-code.\n' ;;
  esac
  case " ${HARNESSES} " in
    *" gemini "*) printf '  Gemini / Antigravity: configure plugins/gemini (MCP: zealakit mcp --root .).\n' ;;
  esac
  case " ${HARNESSES} " in
    *" grok "*) printf '  Grok: configure plugins/grok (MCP: zealakit mcp --root .).\n' ;;
  esac
  case " ${HARNESSES} " in
    *" deepseek "*) printf '  DeepSeek Harness (dsh): configure plugins/deepseek (MCP: zealakit mcp --root .).\n' ;;
  esac
}

main "$@"
