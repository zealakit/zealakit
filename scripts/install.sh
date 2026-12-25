#!/usr/bin/env sh
set -eu

RELEASE_VERSION="1.0.0-beta.13"

main() {
  DRY_RUN=0
  YES=0
  WITH_CODING=0
  WITH_UXUI=0
  WITH_MULTIMEDIA=0
  WITH_3D=0
  WITH_PLUGIN=0
  VERSION="${RELEASE_VERSION}"

  while [ "$#" -gt 0 ]; do
    case "$1" in
      --dry-run) DRY_RUN=1 ;;
      --yes) YES=1 ;;
      --with-coding) WITH_CODING=1 ;;
      --with-uxui) WITH_UXUI=1 ;;
      --with-multimedia) WITH_MULTIMEDIA=1 ;;
      --with-3d) WITH_3D=1 ;;
      --with-plugin) WITH_PLUGIN=1 ;;
      --version)
        shift
        if [ "$#" -eq 0 ] || [ -z "$1" ]; then
          printf 'Error: --version requires a version value.\n' >&2
          exit 2
        fi
        VERSION="$1"
        ;;
      --help|-h)
        cat <<'EOF'
Usage: sh install.sh [options]

Auditable release-pinned installer for Zealakit Analytic Core and optional satellites.
Verify SHA256SUMS before running: sha256sum -c SHA256SUMS --ignore-missing

Options:
  --dry-run          Print detected runtime, harnesses, and planned commands without mutating
  --yes              Non-interactive core install only (satellites require explicit --with-*)
  --version <ver>    Release version/tag to pin (default: 1.0.0-beta.13)
  --with-coding      Include @zealakit/zlk-pack-coding
  --with-uxui        Include @zealakit/zlk-pack-uxui
  --with-multimedia  Include @zealakit/zlk-pack-multimedia (image, video, audio)
  --with-3d          Include @zealakit/zlk-pack-3d (3D scenes & budgets)
  --with-plugin      Show thin plugin setup guidance for detected harnesses after confirmation
  --help, -h         Show this help message
EOF
        exit 0
        ;;
      *)
        printf 'Unknown option: %s\n' "$1" >&2
        exit 2
        ;;
    esac
    shift
  done

  if ! command -v node >/dev/null 2>&1; then
    printf 'Error: Node.js (>=22.12.0) is required.\n' >&2
    exit 1
  fi

  NODE_VER="$(node -v)"
  if ! node -e 'const [M,m]=process.versions.node.split(".").map(Number);process.exit(M>22||(M===22&&m>=12)?0:1)'; then
    printf 'Error: Node.js >=22.12.0 is required (found %s).\n' "$NODE_VER" >&2
    exit 1
  fi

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

  PKGS="zealakit@${VERSION}"
  [ "$WITH_CODING" -eq 1 ] && PKGS="${PKGS} @zealakit/zlk-pack-coding@${VERSION}"
  [ "$WITH_UXUI" -eq 1 ] && PKGS="${PKGS} @zealakit/zlk-pack-uxui@${VERSION}"
  [ "$WITH_MULTIMEDIA" -eq 1 ] && PKGS="${PKGS} @zealakit/zlk-pack-multimedia@${VERSION}"
  [ "$WITH_3D" -eq 1 ] && PKGS="${PKGS} @zealakit/zlk-pack-3d@${VERSION}"

  if [ "$DRY_RUN" -eq 1 ]; then
    printf '[dry-run] Node: %s | Package manager: %s\n' "$NODE_VER" "$PM"
    printf '[dry-run] Detected harnesses: %s\n' "${HARNESSES:-none}"
    printf '[dry-run] Would run: %s %s\n' "$INSTALL_CMD" "$PKGS"
    if [ "$WITH_PLUGIN" -eq 1 ]; then
      printf '[dry-run] Would configure thin plugin guidance for: %s\n' "${HARNESSES:-none}"
    fi
    exit 0
  fi

  if [ "$YES" -eq 0 ]; then
    if [ ! -t 0 ]; then
      printf 'Error: Non-interactive stdin requires --yes.\n' >&2
      exit 2
    fi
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

  if [ "$WITH_PLUGIN" -eq 1 ]; then
    printf '\n[Zealakit] Thin plugin setup guidance:\n'
    case " ${HARNESSES} " in
      *" claude-code "*) printf '  Claude Code: install plugins/claude-code and run /reload-plugins.\n' ;;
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
  fi
}

main "$@"
