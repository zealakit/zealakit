import { ZEALAKIT_CSS_GENERATED_HEADER } from "../types.js";

function withHeader(css: string): string {
  return `${ZEALAKIT_CSS_GENERATED_HEADER}\n${css}`;
}

export function renderVanillaCss(): string {
  return withHeader(renderVanillaCssBody());
}

export function renderSassStylesheet(): string {
  return withHeader(renderSassStylesheetBody());
}

function renderVanillaCssBody(): string {
  return `:root {
  --zk-bg: #ffffff;
  --zk-fg: #111827;
  --zk-muted: #6b7280;
  --zk-border: #e5e7eb;
  --zk-surface: #f3f4f6;
  --zk-accent: #111827;
  --zk-accent-fg: #ffffff;
  --zk-destructive: #dc2626;
  --zk-focus-ring: #2563eb;
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;
  --radius-full: 9999px;
  --zk-radius: var(--radius-md);
}

@media (prefers-color-scheme: dark) {
  :root {
    --zk-bg: #0a0a0a;
    --zk-fg: #f9fafb;
    --zk-muted: #9ca3af;
    --zk-border: #262626;
    --zk-surface: #171717;
    --zk-accent: #f9fafb;
    --zk-accent-fg: #0a0a0a;
    --zk-destructive: #ef4444;
    --zk-focus-ring: #60a5fa;
  }
}

.zk-icon { width: 1rem; height: 1rem; flex-shrink: 0; }
.zk-chevron { transition: transform 150ms ease; }
.zk-icon-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 1.75rem; height: 1.75rem; border: 0; border-radius: 0.375rem;
  background: transparent; color: inherit; cursor: pointer; opacity: 0.7;
}
.zk-icon-btn:hover { opacity: 1; background: var(--zk-surface); }

.zk-backdrop { position: fixed; inset: 0; z-index: 50; background: rgb(0 0 0 / 0.5); }
.zk-backdrop[data-state="closed"] { opacity: 0; }
.zk-dialog-content {
  position: fixed; left: 50%; top: 50%; z-index: 50; width: min(100% - 2rem, 32rem);
  transform: translate(-50%, -50%); display: grid; gap: 1rem; padding: 1.5rem;
  border: 1px solid var(--zk-border); border-radius: var(--zk-radius);
  background: var(--zk-bg); color: var(--zk-fg); box-shadow: 0 12px 32px rgb(0 0 0 / 0.16);
}
.zk-dialog-close { position: absolute; top: 0.75rem; right: 0.75rem; }
.zk-dialog-header { display: flex; flex-direction: column; gap: 0.25rem; }
.zk-dialog-title { margin: 0; font-size: 1.05rem; font-weight: 600; }
.zk-dialog-description { margin: 0; font-size: 0.875rem; color: var(--zk-muted); }
.zk-dialog-footer { display: flex; justify-content: flex-end; gap: 0.5rem; }
.zk-popover-content, .zk-menu-content, .zk-select-popover {
  z-index: 50; border: 1px solid var(--zk-border); border-radius: var(--zk-radius);
  background: var(--zk-bg); color: var(--zk-fg); box-shadow: 0 8px 24px rgb(0 0 0 / 0.12);
}
.zk-popover-content { padding: 1rem; width: 18rem; font-size: 0.875rem; }
.zk-tooltip-content {
  z-index: 50; padding: 0.35rem 0.65rem; border-radius: 0.375rem;
  background: var(--zk-accent); color: var(--zk-accent-fg); font-size: 0.75rem;
}
.zk-menu-content { min-width: 11rem; padding: 0.25rem; }
.zk-menu-item, .zk-select-item {
  display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
  padding: 0.4rem 0.6rem; border-radius: 0.375rem; font-size: 0.875rem; cursor: default;
}
.zk-menu-item[data-highlighted], .zk-select-item[data-highlighted] { background: var(--zk-surface); }
.zk-menu-item[data-disabled], .zk-select-item[data-disabled] { opacity: 0.5; pointer-events: none; }

.zk-alert, .zk-toast-root {
  position: relative; display: flex; align-items: flex-start; gap: 0.75rem;
  padding: 1rem; border: 1px solid var(--zk-border); border-radius: var(--zk-radius);
  background: var(--zk-bg); color: var(--zk-fg); font-size: 0.875rem;
}
.zk-alert-title, .zk-toast-title { font-weight: 600; }
.zk-alert-description, .zk-toast-description { color: var(--zk-muted); margin-top: 0.2rem; }
.zk-alert-close, .zk-toast-close { margin-left: auto; }
.zk-toast-region {
  position: fixed; right: 1rem; bottom: 1rem; z-index: 50;
  display: flex; flex-direction: column; gap: 0.5rem; width: min(100% - 2rem, 24rem);
}

.zk-native-select, .zk-select { position: relative; display: inline-flex; width: 100%; }
.zk-select { flex-direction: column; }
.zk-native-select-control, .zk-select-trigger, .zk-input, .zk-date-input {
  display: inline-flex; align-items: center; gap: 0.5rem; width: 100%; height: 2.25rem;
  padding: 0 0.75rem; border: 1px solid var(--zk-border); border-radius: var(--zk-radius);
  background: var(--zk-bg); color: var(--zk-fg); font-size: 0.875rem;
}
.zk-native-select-control { appearance: none; padding-right: 2rem; }
.zk-native-select-indicator { position: absolute; right: 0.6rem; pointer-events: none; color: var(--zk-muted); }
.zk-select-trigger { justify-content: space-between; cursor: pointer; }
.zk-select-popover { margin-top: 0.25rem; padding: 0.25rem; max-height: 15rem; overflow: auto; }
.zk-select-empty, .zk-tree-empty { padding: 1rem; text-align: center; font-size: 0.875rem; color: var(--zk-muted); }

.zk-accordion { width: 100%; }
.zk-accordion-item { border-bottom: 1px solid var(--zk-border); }
.zk-accordion-trigger, .zk-collapsible-trigger {
  display: flex; align-items: center; justify-content: space-between; width: 100%;
  padding: 0.75rem 0; border: 0; background: transparent; color: inherit;
  font-size: 0.875rem; font-weight: 500; cursor: pointer;
}
.zk-accordion-trigger[data-state="open"] .zk-chevron,
.zk-collapsible-trigger[data-state="open"] .zk-chevron { transform: rotate(180deg); }
.zk-accordion-content, .zk-collapsible-content { padding-bottom: 0.75rem; font-size: 0.875rem; color: var(--zk-muted); }

.zk-tree { display: flex; flex-direction: column; gap: 0.125rem; font-size: 0.875rem; }
.zk-tree-item { display: block; padding: 0.35rem 0.5rem; border-radius: 0.375rem; }
.zk-tree-item[data-selected] { background: var(--zk-surface); }
.zk-tree-toggle { display: inline-flex; align-items: center; justify-content: center; width: 1.25rem; height: 1.25rem; border: 0; background: transparent; cursor: pointer; }
.zk-tree-toggle[data-expanded="true"] .zk-chevron { transform: rotate(90deg); }

.zk-otp-group { display: inline-flex; align-items: center; gap: 0.5rem; }
.zk-otp-slot {
  display: flex; align-items: center; justify-content: center; width: 2.25rem; height: 2.25rem;
  border: 1px solid var(--zk-border); border-radius: 0.375rem; font-size: 0.875rem; font-weight: 500;
}
.zk-otp-slot[data-active="true"] { outline: 2px solid var(--zk-accent); }

.zk-date-panel {
  display: inline-flex; flex-direction: column; gap: 0.5rem; padding: 0.75rem;
  border: 1px solid var(--zk-border); border-radius: var(--zk-radius); background: var(--zk-bg);
}
.zk-date-panel-header { display: flex; align-items: center; justify-content: space-between; font-size: 0.875rem; font-weight: 500; }
.zk-date-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.25rem; text-align: center; }
.zk-date-cell {
  display: inline-flex; align-items: center; justify-content: center; width: 2rem; height: 2rem;
  border: 0; border-radius: 0.375rem; background: transparent; color: inherit; cursor: pointer;
}
.zk-date-cell:hover { background: var(--zk-surface); }
.zk-date-cell[data-selected] { background: var(--zk-accent); color: var(--zk-accent-fg); }
.zk-date-cell[data-disabled] { opacity: 0.4; pointer-events: none; }

.zk-calendar { display: flex; flex-direction: column; gap: 0.75rem; padding: 1rem; border: 1px solid var(--zk-border); border-radius: var(--zk-radius); background: var(--zk-bg); }
.zk-calendar-header { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
.zk-calendar-title { font-size: 0.875rem; font-weight: 600; }
.zk-calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.25rem; font-size: 0.875rem; }
.zk-calendar-cell { min-height: 4rem; padding: 0.375rem; border: 1px solid var(--zk-border); border-radius: 0.375rem; }
.zk-calendar-cell[data-selected] { border-color: var(--zk-accent); }
.zk-time-panel { display: inline-flex; flex-direction: column; gap: 0.25rem; max-height: 15rem; overflow: auto; padding: 0.5rem; border: 1px solid var(--zk-border); border-radius: var(--zk-radius); background: var(--zk-bg); }
.zk-time-option { display: flex; align-items: center; padding: 0.35rem 0.6rem; border-radius: 0.375rem; font-size: 0.875rem; cursor: default; }
.zk-time-option:hover { background: var(--zk-surface); }
.zk-time-option[data-selected] { background: var(--zk-accent); color: var(--zk-accent-fg); }
.zk-datetime-panel { display: inline-flex; flex-wrap: wrap; align-items: flex-start; gap: 0.75rem; padding: 0.75rem; border: 1px solid var(--zk-border); border-radius: var(--zk-radius); background: var(--zk-bg); }

.zk-datagrid { width: 100%; overflow: auto; border: 1px solid var(--zk-border); border-radius: var(--zk-radius); font-size: 0.875rem; }

.zk-button {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
  border: 1px solid transparent; border-radius: var(--zk-radius); font-weight: 500;
  cursor: pointer; transition: background-color 150ms ease, opacity 150ms ease;
}
.zk-button:focus-visible, .zk-input:focus-visible, .zk-checkbox-input:focus-visible, .zk-radio-input:focus-visible {
  outline: 2px solid var(--zk-focus-ring); outline-offset: 2px;
}
.zk-button:disabled, .zk-input:disabled, .zk-checkbox-input:disabled, .zk-radio-input:disabled {
  opacity: 0.5; cursor: not-allowed;
}
.zk-input--sm { height: 2rem; padding: 0 0.625rem; font-size: 0.75rem; border-radius: var(--radius-sm); }
.zk-input--md { height: 2.25rem; padding: 0 0.75rem; font-size: 0.875rem; border-radius: var(--radius-md); }
.zk-input--lg { height: 2.5rem; padding: 0 0.875rem; font-size: 1rem; border-radius: var(--radius-lg); }
.zk-input--invalid, .zk-input[aria-invalid="true"] { border-color: var(--zk-destructive); }
.zk-button--default { background: var(--zk-accent); color: var(--zk-accent-fg); }
.zk-button--default:hover:not(:disabled) { opacity: 0.9; }
.zk-button--secondary { background: var(--zk-surface); color: var(--zk-fg); }
.zk-button--secondary:hover:not(:disabled) { opacity: 0.9; }
.zk-button--outline { border-color: var(--zk-border); background: transparent; color: var(--zk-fg); }
.zk-button--outline:hover:not(:disabled) { background: var(--zk-surface); }
.zk-button--ghost { background: transparent; color: var(--zk-fg); }
.zk-button--ghost:hover:not(:disabled) { background: var(--zk-surface); }
.zk-button--destructive { background: var(--zk-destructive); color: #ffffff; }
.zk-button--destructive:hover:not(:disabled) { opacity: 0.9; }
.zk-button--sm { height: 2rem; padding: 0 0.75rem; font-size: 0.75rem; border-radius: var(--radius-sm); }
.zk-button--md { height: 2.25rem; padding: 0 1rem; font-size: 0.875rem; border-radius: var(--radius-md); }
.zk-button--lg { height: 2.5rem; padding: 0 1.5rem; font-size: 1rem; border-radius: var(--radius-lg); }
.zk-button--icon { height: 2.25rem; width: 2.25rem; padding: 0; border-radius: var(--radius-md); }

.zk-checkbox, .zk-radio-item { display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.875rem; cursor: pointer; user-select: none; }
.zk-checkbox-input, .zk-radio-input { width: 1rem; height: 1rem; accent-color: var(--zk-accent); }
.zk-radio-group { display: flex; flex-direction: column; gap: 0.5rem; }

.zk-switch { display: inline-flex; align-items: center; width: 2.75rem; height: 1.5rem; padding: 2px; border: 0; border-radius: 9999px; background: var(--zk-border); cursor: pointer; transition: background-color 150ms ease; }
.zk-switch[data-state="checked"] { background: var(--zk-accent); }
.zk-switch-thumb { display: block; width: 1.25rem; height: 1.25rem; border-radius: 9999px; background: var(--zk-bg); transition: transform 150ms ease; }
.zk-switch-thumb[data-state="checked"] { transform: translateX(1.25rem); }
.zk-toggle-btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.375rem; height: 2.25rem; padding: 0 0.75rem; border: 1px solid var(--zk-border); border-radius: var(--zk-radius); background: transparent; color: var(--zk-fg); font-size: 0.875rem; font-weight: 500; cursor: pointer; }
.zk-toggle-btn[data-state="on"] { background: var(--zk-accent); color: var(--zk-accent-fg); border-color: var(--zk-accent); }
.zk-toggle-group { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.25rem; border: 1px solid var(--zk-border); border-radius: var(--zk-radius); }

.zk-progress-bar { display: flex; flex-direction: column; gap: 0.375rem; width: 100%; }
.zk-progress-track { position: relative; width: 100%; height: 0.5rem; overflow: hidden; border-radius: 9999px; background: var(--zk-surface); }
.zk-progress-indicator { height: 100%; background: var(--zk-accent); transition: width 300ms ease; }
.zk-progress-circle { position: relative; display: inline-flex; align-items: center; justify-content: center; }
.zk-progress-circle-track { stroke: var(--zk-border); }
.zk-progress-circle-indicator { stroke: var(--zk-accent); transition: stroke-dashoffset 300ms ease; }
.zk-progress-circle-label { font-size: 0.75rem; font-weight: 500; font-variant-numeric: tabular-nums; }
.zk-stepper { display: flex; flex-direction: column; gap: 1rem; width: 100%; }
.zk-stepper-list { display: flex; align-items: center; gap: 0.5rem; }
.zk-stepper-step { display: flex; flex: 1; align-items: center; gap: 0.5rem; }
.zk-stepper-trigger { display: inline-flex; align-items: center; gap: 0.5rem; border: 0; background: transparent; color: var(--zk-muted); font-size: 0.875rem; font-weight: 500; cursor: pointer; }
.zk-stepper-trigger[data-active], .zk-stepper-trigger[data-completed] { color: var(--zk-fg); }
.zk-stepper-indicator { display: inline-flex; align-items: center; justify-content: center; width: 1.75rem; height: 1.75rem; border: 1px solid var(--zk-border); border-radius: 9999px; font-size: 0.75rem; font-weight: 600; }
.zk-stepper-indicator[data-active], .zk-stepper-indicator[data-completed] { border-color: var(--zk-accent); background: var(--zk-accent); color: var(--zk-accent-fg); }
.zk-stepper-title { font-size: 0.875rem; font-weight: 500; }
.zk-stepper-content { padding: 1rem; border: 1px solid var(--zk-border); border-radius: var(--zk-radius); font-size: 0.875rem; }
`;
}

function renderSassStylesheetBody(): string {
  return `// Modular Sass stylesheet for Zealakit Headless UI wrappers.
// Customize tokens via CSS custom properties (:root) or Sass variables below.
$zk-radius-sm: 0.25rem !default;
$zk-radius-md: 0.5rem !default;
$zk-radius-lg: 0.75rem !default;
$zk-radius-xl: 1rem !default;
$zk-radius-full: 9999px !default;
$zk-radius: $zk-radius-md !default;

:root {
  --zk-bg: #ffffff;
  --zk-fg: #111827;
  --zk-muted: #6b7280;
  --zk-border: #e5e7eb;
  --zk-surface: #f3f4f6;
  --zk-accent: #111827;
  --zk-accent-fg: #ffffff;
  --zk-destructive: #dc2626;
  --zk-focus-ring: #2563eb;
  --radius-sm: #{$zk-radius-sm};
  --radius-md: #{$zk-radius-md};
  --radius-lg: #{$zk-radius-lg};
  --radius-xl: #{$zk-radius-xl};
  --radius-full: #{$zk-radius-full};
  --zk-radius: #{$zk-radius};
}

@media (prefers-color-scheme: dark) {
  :root {
    --zk-bg: #0a0a0a;
    --zk-fg: #f9fafb;
    --zk-muted: #9ca3af;
    --zk-border: #262626;
    --zk-surface: #171717;
    --zk-accent: #f9fafb;
    --zk-accent-fg: #0a0a0a;
    --zk-destructive: #ef4444;
    --zk-focus-ring: #60a5fa;
  }
}

.zk-icon {
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
}

.zk-chevron {
  transition: transform 150ms ease;
}

.zk-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 0;
  border-radius: 0.375rem;
  background: transparent;
  color: inherit;
  cursor: pointer;
  opacity: 0.7;

  &:hover {
    opacity: 1;
    background: var(--zk-surface);
  }
}

.zk-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgb(0 0 0 / 0.5);

  &[data-state="closed"] {
    opacity: 0;
  }
}

.zk-dialog {
  &-content {
    position: fixed;
    left: 50%;
    top: 50%;
    z-index: 50;
    width: min(100% - 2rem, 32rem);
    transform: translate(-50%, -50%);
    display: grid;
    gap: 1rem;
    padding: 1.5rem;
    border: 1px solid var(--zk-border);
    border-radius: var(--zk-radius);
    background: var(--zk-bg);
    color: var(--zk-fg);
    box-shadow: 0 12px 32px rgb(0 0 0 / 0.16);
  }

  &-close {
    position: absolute;
    top: 0.75rem;
    right: 0.75rem;
  }

  &-header {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  &-title {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 600;
  }

  &-description {
    margin: 0;
    font-size: 0.875rem;
    color: var(--zk-muted);
  }

  &-footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
  }
}

.zk-popover-content,
.zk-menu-content,
.zk-select-popover {
  z-index: 50;
  border: 1px solid var(--zk-border);
  border-radius: var(--zk-radius);
  background: var(--zk-bg);
  color: var(--zk-fg);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.12);
}

.zk-popover-content {
  padding: 1rem;
  width: 18rem;
  font-size: 0.875rem;
}

.zk-tooltip-content {
  z-index: 50;
  padding: 0.35rem 0.65rem;
  border-radius: 0.375rem;
  background: var(--zk-accent);
  color: var(--zk-accent-fg);
  font-size: 0.75rem;
}

.zk-menu-content {
  min-width: 11rem;
  padding: 0.25rem;
}

.zk-menu-item,
.zk-select-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.4rem 0.6rem;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  cursor: default;

  &[data-highlighted] {
    background: var(--zk-surface);
  }

  &[data-disabled] {
    opacity: 0.5;
    pointer-events: none;
  }
}

.zk-alert,
.zk-toast-root {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 1rem;
  border: 1px solid var(--zk-border);
  border-radius: var(--zk-radius);
  background: var(--zk-bg);
  color: var(--zk-fg);
  font-size: 0.875rem;
}

.zk-alert-title,
.zk-toast-title {
  font-weight: 600;
}

.zk-alert-description,
.zk-toast-description {
  color: var(--zk-muted);
  margin-top: 0.2rem;
}

.zk-alert-close,
.zk-toast-close {
  margin-left: auto;
}

.zk-toast-region {
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: min(100% - 2rem, 24rem);
}

.zk-native-select,
.zk-select {
  position: relative;
  display: inline-flex;
  width: 100%;
}

.zk-select {
  flex-direction: column;
}

.zk-native-select-control,
.zk-select-trigger,
.zk-input,
.zk-date-input {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  height: 2.25rem;
  padding: 0 0.75rem;
  border: 1px solid var(--zk-border);
  border-radius: var(--zk-radius);
  background: var(--zk-bg);
  color: var(--zk-fg);
  font-size: 0.875rem;
}

.zk-native-select-control {
  appearance: none;
  padding-right: 2rem;
}

.zk-native-select-indicator {
  position: absolute;
  right: 0.6rem;
  pointer-events: none;
  color: var(--zk-muted);
}

.zk-select-trigger {
  justify-content: space-between;
  cursor: pointer;
}

.zk-select-popover {
  margin-top: 0.25rem;
  padding: 0.25rem;
  max-height: 15rem;
  overflow: auto;
}

.zk-select-empty,
.zk-tree-empty {
  padding: 1rem;
  text-align: center;
  font-size: 0.875rem;
  color: var(--zk-muted);
}

.zk-accordion {
  width: 100%;

  &-item {
    border-bottom: 1px solid var(--zk-border);
  }
}

.zk-accordion-trigger,
.zk-collapsible-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 0.75rem 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;

  &[data-state="open"] .zk-chevron {
    transform: rotate(180deg);
  }
}

.zk-accordion-content,
.zk-collapsible-content {
  padding-bottom: 0.75rem;
  font-size: 0.875rem;
  color: var(--zk-muted);
}

.zk-tree {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  font-size: 0.875rem;

  &-item {
    display: block;
    padding: 0.35rem 0.5rem;
    border-radius: 0.375rem;

    &[data-selected] {
      background: var(--zk-surface);
    }
  }

  &-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.25rem;
    height: 1.25rem;
    border: 0;
    background: transparent;
    cursor: pointer;

    &[data-expanded="true"] .zk-chevron {
      transform: rotate(90deg);
    }
  }
}

.zk-otp-group {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.zk-otp-slot {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--zk-border);
  border-radius: 0.375rem;
  font-size: 0.875rem;
  font-weight: 500;

  &[data-active="true"] {
    outline: 2px solid var(--zk-accent);
  }
}

.zk-date {
  &-panel {
    display: inline-flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.75rem;
    border: 1px solid var(--zk-border);
    border-radius: var(--zk-radius);
    background: var(--zk-bg);
  }

  &-panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.875rem;
    font-weight: 500;
  }

  &-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 0.25rem;
    text-align: center;
  }

  &-cell {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    border: 0;
    border-radius: 0.375rem;
    background: transparent;
    color: inherit;
    cursor: pointer;

    &:hover {
      background: var(--zk-surface);
    }

    &[data-selected] {
      background: var(--zk-accent);
      color: var(--zk-accent-fg);
    }

    &[data-disabled] {
      opacity: 0.4;
      pointer-events: none;
    }
  }
}

.zk-calendar {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
  border: 1px solid var(--zk-border);
  border-radius: var(--zk-radius);
  background: var(--zk-bg);

  &-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }

  &-title {
    font-size: 0.875rem;
    font-weight: 600;
  }

  &-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 0.25rem;
    font-size: 0.875rem;
  }

  &-cell {
    min-height: 4rem;
    padding: 0.375rem;
    border: 1px solid var(--zk-border);
    border-radius: 0.375rem;

    &[data-selected] {
      border-color: var(--zk-accent);
    }
  }
}

.zk-time-panel {
  display: inline-flex;
  flex-direction: column;
  gap: 0.25rem;
  max-height: 15rem;
  overflow: auto;
  padding: 0.5rem;
  border: 1px solid var(--zk-border);
  border-radius: var(--zk-radius);
  background: var(--zk-bg);
}

.zk-time-option {
  display: flex;
  align-items: center;
  padding: 0.35rem 0.6rem;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  cursor: default;

  &:hover {
    background: var(--zk-surface);
  }

  &[data-selected] {
    background: var(--zk-accent);
    color: var(--zk-accent-fg);
  }
}

.zk-datetime-panel {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.75rem;
  border: 1px solid var(--zk-border);
  border-radius: var(--zk-radius);
  background: var(--zk-bg);
}

.zk-datagrid {
  width: 100%;
  overflow: auto;
  border: 1px solid var(--zk-border);
  border-radius: var(--zk-radius);
  font-size: 0.875rem;
}

.zk-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 1px solid transparent;
  border-radius: var(--zk-radius);
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease, opacity 150ms ease;

  &:focus-visible {
    outline: 2px solid var(--zk-accent);
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &--default {
    background: var(--zk-accent);
    color: var(--zk-accent-fg);

    &:hover:not(:disabled) {
      opacity: 0.9;
    }
  }

  &--outline {
    border-color: var(--zk-border);
    background: transparent;
    color: var(--zk-fg);

    &:hover:not(:disabled) {
      background: var(--zk-surface);
    }
  }

  &--ghost {
    background: transparent;
    color: var(--zk-fg);

    &:hover:not(:disabled) {
      background: var(--zk-surface);
    }
  }

  &--destructive {
    background: #dc2626;
    color: #ffffff;

    &:hover:not(:disabled) {
      background: #b91c1c;
    }
  }

  &--sm {
    height: 2rem;
    padding: 0 0.75rem;
    font-size: 0.75rem;
  }

  &--md {
    height: 2.25rem;
    padding: 0 1rem;
    font-size: 0.875rem;
  }

  &--lg {
    height: 2.5rem;
    padding: 0 1.5rem;
    font-size: 1rem;
  }
}

.zk-input {
  &:focus-visible {
    outline: 2px solid var(--zk-accent);
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &[aria-invalid="true"] {
    border-color: #dc2626;
  }
}

.zk-checkbox,
.zk-radio-item {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  cursor: pointer;
  user-select: none;
}

.zk-checkbox-input,
.zk-radio-input {
  width: 1rem;
  height: 1rem;
  accent-color: var(--zk-accent);

  &:focus-visible {
    outline: 2px solid var(--zk-accent);
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.zk-radio-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.zk-switch {
  display: inline-flex;
  align-items: center;
  width: 2.75rem;
  height: 1.5rem;
  padding: 2px;
  border: 0;
  border-radius: 9999px;
  background: var(--zk-border);
  cursor: pointer;
  transition: background-color 150ms ease;

  &[data-state="checked"] {
    background: var(--zk-accent);
  }

  &-thumb {
    display: block;
    width: 1.25rem;
    height: 1.25rem;
    border-radius: 9999px;
    background: var(--zk-bg);
    transition: transform 150ms ease;

    &[data-state="checked"] {
      transform: translateX(1.25rem);
    }
  }
}

.zk-toggle-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  height: 2.25rem;
  padding: 0 0.75rem;
  border: 1px solid var(--zk-border);
  border-radius: var(--zk-radius);
  background: transparent;
  color: var(--zk-fg);
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;

  &[data-state="on"] {
    background: var(--zk-accent);
    color: var(--zk-accent-fg);
    border-color: var(--zk-accent);
  }
}

.zk-toggle-group {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem;
  border: 1px solid var(--zk-border);
  border-radius: var(--zk-radius);
}

.zk-progress-bar {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  width: 100%;
}

.zk-progress-track {
  position: relative;
  width: 100%;
  height: 0.5rem;
  overflow: hidden;
  border-radius: 9999px;
  background: var(--zk-surface);
}

.zk-progress-indicator {
  height: 100%;
  background: var(--zk-accent);
  transition: width 300ms ease;
}

.zk-progress-circle {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;

  &-track {
    stroke: var(--zk-border);
  }

  &-indicator {
    stroke: var(--zk-accent);
    transition: stroke-dashoffset 300ms ease;
  }

  &-label {
    font-size: 0.75rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
}

.zk-stepper {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;

  &-list {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  &-step {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 0.5rem;
  }

  &-trigger {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    border: 0;
    background: transparent;
    color: var(--zk-muted);
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;

    &[data-active],
    &[data-completed] {
      color: var(--zk-fg);
    }
  }

  &-indicator {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.75rem;
    height: 1.75rem;
    border: 1px solid var(--zk-border);
    border-radius: 9999px;
    font-size: 0.75rem;
    font-weight: 600;

    &[data-active],
    &[data-completed] {
      border-color: var(--zk-accent);
      background: var(--zk-accent);
      color: var(--zk-accent-fg);
    }
  }

  &-title {
    font-size: 0.875rem;
    font-weight: 500;
  }

  &-content {
    padding: 1rem;
    border: 1px solid var(--zk-border);
    border-radius: var(--zk-radius);
    font-size: 0.875rem;
  }
}
`;
}
