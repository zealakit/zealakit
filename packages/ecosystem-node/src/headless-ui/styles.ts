export type HeadlessCssMode = "tailwind" | "unocss" | "sass" | "vanilla";

/** Determine styling strategy from selected recipes: Tailwind, UnoCSS, Sass, or vanilla CSS. */
export function resolveHeadlessCssMode(recipeIds: readonly string[]): HeadlessCssMode {
  const ids = new Set(recipeIds);
  if (
    ids.has("tailwindcss") ||
    ids.has("shadcn-ui") ||
    ids.has("shadcn-vue") ||
    ids.has("nuxt-ui")
  ) {
    return "tailwind";
  }
  if (ids.has("unocss")) {
    return "unocss";
  }
  if (ids.has("sass")) {
    return "sass";
  }
  return "vanilla";
}

export function renderCnHelper(mode: HeadlessCssMode): string {
  if (mode === "tailwind") {
    return `import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
`;
  }
  return `import { type ClassValue, clsx } from "clsx";

export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
`;
}

export function stylesheetFilename(mode: HeadlessCssMode): string | undefined {
  if (mode === "sass") return "headless-ui.scss";
  if (mode === "vanilla") return "headless-ui.css";
  return undefined;
}

export type HeadlessClassMap = {
  // Overlay
  backdrop: string;
  dialogContent: string;
  dialogHeader: string;
  dialogTitle: string;
  dialogDescription: string;
  dialogFooter: string;
  dialogClose: string;
  popoverContent: string;
  tooltipContent: string;
  menuContent: string;
  menuItem: string;
  // Notice (decoupled from overlay)
  alert: string;
  alertTitle: string;
  alertDescription: string;
  alertClose: string;
  toastRegion: string;
  toastRoot: string;
  toastTitle: string;
  toastDescription: string;
  toastClose: string;
  // Omniselect (native-select & select separated)
  nativeSelectRoot: string;
  nativeSelectControl: string;
  nativeSelectIndicator: string;
  selectRoot: string;
  selectTrigger: string;
  selectPopover: string;
  selectItem: string;
  selectEmpty: string;
  // Disclosure
  accordion: string;
  accordionItem: string;
  accordionTrigger: string;
  accordionContent: string;
  collapsibleTrigger: string;
  collapsibleContent: string;
  // TreeView
  tree: string;
  treeItem: string;
  treeToggle: string;
  treeLabel: string;
  treeEmpty: string;
  // Pattern Input
  input: string;
  otpGroup: string;
  otpSlot: string;
  // Chrono (calendar, date-picker, time-picker, datetime-picker)
  calendar: string;
  calendarHeader: string;
  calendarTitle: string;
  calendarGrid: string;
  calendarCell: string;
  dateInput: string;
  dateClear: string;
  datePanel: string;
  datePanelHeader: string;
  dateNavButton: string;
  dateGrid: string;
  dateCell: string;
  timePanel: string;
  timeOption: string;
  datetimePanel: string;
  // DataGrid
  dataGrid: string;
  // Native HTML controls (button, input, checkbox, radio-group)
  buttonBase: string;
  buttonDefault: string;
  buttonSecondary: string;
  buttonOutline: string;
  buttonGhost: string;
  buttonDestructive: string;
  buttonSm: string;
  buttonMd: string;
  buttonLg: string;
  buttonIcon: string;
  inputSm: string;
  inputMd: string;
  inputLg: string;
  inputInvalid: string;
  checkboxLabel: string;
  checkboxInput: string;
  radioGroup: string;
  radioItem: string;
  radioInput: string;
  // Toggle (switch, toggle-button, toggle-group)
  switchRoot: string;
  switchThumb: string;
  toggleButton: string;
  toggleGroup: string;
  // Progress (progress-bar, progress-circle, stepper)
  progressBar: string;
  progressBarTrack: string;
  progressBarIndicator: string;
  progressCircle: string;
  progressCircleTrack: string;
  progressCircleIndicator: string;
  progressCircleLabel: string;
  stepper: string;
  stepperList: string;
  stepperStep: string;
  stepperTrigger: string;
  stepperIndicator: string;
  stepperTitle: string;
  stepperContent: string;
  // Shared icon size
  iconSm: string;
  iconChevron: string;
};

const UTILITY_CLASSES: HeadlessClassMap = {
  backdrop:
    "fixed inset-0 z-50 bg-black/50 backdrop-blur-xs transition-opacity data-[state=closed]:opacity-0",
  dialogContent:
    "fixed left-1/2 top-1/2 z-50 grid w-full max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border border-neutral-200 bg-white p-6 shadow-lg dark:border-neutral-800 dark:bg-neutral-950",
  dialogHeader: "flex flex-col space-y-1.5 text-left",
  dialogTitle: "text-lg font-semibold leading-none tracking-tight",
  dialogDescription: "text-sm text-neutral-500 dark:text-neutral-400",
  dialogFooter: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
  dialogClose:
    "absolute right-4 top-4 inline-flex h-7 w-7 items-center justify-center rounded-md opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2",
  popoverContent:
    "z-50 w-72 rounded-md border border-neutral-200 bg-white p-4 text-sm shadow-md outline-none dark:border-neutral-800 dark:bg-neutral-950",
  tooltipContent:
    "z-50 rounded-md bg-neutral-900 px-3 py-1.5 text-xs text-white shadow-md dark:bg-neutral-100 dark:text-neutral-900",
  menuContent:
    "z-50 min-w-44 overflow-hidden rounded-md border border-neutral-200 bg-white p-1 shadow-md dark:border-neutral-800 dark:bg-neutral-950",
  menuItem:
    "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-neutral-100 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 dark:data-[highlighted]:bg-neutral-800",

  alert:
    "relative flex w-full items-start gap-3 rounded-lg border border-neutral-200 bg-white p-4 text-sm dark:border-neutral-800 dark:bg-neutral-950",
  alertTitle: "font-medium leading-none tracking-tight",
  alertDescription: "mt-1 text-neutral-600 dark:text-neutral-400",
  alertClose:
    "ml-auto inline-flex h-6 w-6 items-center justify-center rounded-md opacity-70 hover:opacity-100",
  toastRegion: "fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 outline-none",
  toastRoot:
    "relative flex w-full items-start gap-3 rounded-lg border border-neutral-200 bg-white p-4 text-sm shadow-lg dark:border-neutral-800 dark:bg-neutral-950",
  toastTitle: "font-semibold",
  toastDescription: "text-neutral-600 dark:text-neutral-400",
  toastClose:
    "ml-auto inline-flex h-6 w-6 items-center justify-center rounded-md opacity-70 hover:opacity-100",

  nativeSelectRoot: "relative inline-flex w-full items-center",
  nativeSelectControl:
    "h-9 w-full appearance-none rounded-md border border-neutral-300 bg-transparent px-3 pr-8 text-sm shadow-xs outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700",
  nativeSelectIndicator: "pointer-events-none absolute right-2.5 text-neutral-500",
  selectRoot: "relative inline-flex w-full flex-col",
  selectTrigger:
    "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-neutral-300 bg-transparent px-3 text-sm shadow-xs outline-none focus:ring-2 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 dark:border-neutral-700",
  selectPopover:
    "z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border border-neutral-200 bg-white p-1 shadow-md dark:border-neutral-800 dark:bg-neutral-950",
  selectItem:
    "relative flex cursor-default select-none items-center justify-between rounded-sm px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-neutral-100 data-[selected]:font-medium data-[disabled]:opacity-50 dark:data-[highlighted]:bg-neutral-800",
  selectEmpty: "px-2 py-4 text-center text-sm text-neutral-500",

  accordion: "w-full divide-y divide-neutral-200 dark:divide-neutral-800",
  accordionItem: "py-1",
  accordionTrigger:
    "flex w-full items-center justify-between py-3 text-left text-sm font-medium transition-colors hover:underline [&[data-state=open]>svg]:rotate-180",
  accordionContent: "overflow-hidden pb-3 text-sm text-neutral-600 dark:text-neutral-400",
  collapsibleTrigger:
    "inline-flex items-center gap-2 text-sm font-medium [&[data-state=open]>svg]:rotate-180",
  collapsibleContent: "overflow-hidden pt-2 text-sm",

  tree: "flex flex-col gap-0.5 text-sm outline-none",
  treeItem:
    "block rounded-md px-2 py-1.5 outline-none data-[selected]:bg-neutral-100 data-[disabled]:opacity-50 dark:data-[selected]:bg-neutral-800",
  treeToggle:
    "inline-flex h-5 w-5 items-center justify-center rounded-sm hover:bg-neutral-200/60 [&[data-expanded=true]>svg]:rotate-90 dark:hover:bg-neutral-700/60",
  treeLabel: "truncate",
  treeEmpty: "px-2 py-4 text-center text-sm text-neutral-500",

  input:
    "flex w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] shadow-xs outline-none transition-colors placeholder:text-[var(--color-text-muted)] focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
  inputSm: "h-8 px-2.5 text-xs",
  inputMd: "h-9 px-3 py-1 text-sm",
  inputLg: "h-10 px-3.5 text-base",
  inputInvalid: "border-[var(--color-destructive)] focus-visible:ring-[var(--color-destructive)]",
  otpGroup: "inline-flex items-center gap-2",
  otpSlot:
    "flex h-9 w-9 items-center justify-center rounded-md border border-neutral-300 text-sm font-medium data-[active=true]:ring-2 dark:border-neutral-700",

  calendar:
    "flex flex-col gap-3 rounded-lg border border-neutral-200 bg-white p-4 shadow-xs dark:border-neutral-800 dark:bg-neutral-950",
  calendarHeader: "flex items-center justify-between gap-2",
  calendarTitle: "text-sm font-semibold",
  calendarGrid: "grid grid-cols-7 gap-1 text-sm",
  calendarCell:
    "min-h-16 rounded-md border border-neutral-100 p-1.5 text-left hover:bg-neutral-50 data-[selected]:border-neutral-900 dark:border-neutral-900 dark:hover:bg-neutral-900 dark:data-[selected]:border-neutral-100",
  dateInput:
    "inline-flex h-9 items-center gap-1.5 rounded-md border border-neutral-300 px-3 text-sm focus-within:ring-2 dark:border-neutral-700",
  dateClear: "ml-auto inline-flex h-5 w-5 items-center justify-center opacity-60 hover:opacity-100",
  datePanel:
    "inline-flex flex-col gap-2 rounded-lg border border-neutral-200 bg-white p-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-950",
  datePanelHeader: "flex items-center justify-between gap-2 text-sm font-medium",
  dateNavButton:
    "inline-flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-800",
  dateGrid: "grid grid-cols-7 gap-1 text-center text-sm",
  dateCell:
    "inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-neutral-100 data-[selected]:bg-neutral-900 data-[selected]:text-white data-[disabled]:opacity-40 dark:hover:bg-neutral-800 dark:data-[selected]:bg-neutral-100 dark:data-[selected]:text-neutral-900",
  timePanel:
    "inline-flex max-h-60 flex-col gap-1 overflow-auto rounded-lg border border-neutral-200 bg-white p-2 shadow-sm dark:border-neutral-800 dark:bg-neutral-950",
  timeOption:
    "flex cursor-default items-center rounded-md px-2.5 py-1.5 text-sm hover:bg-neutral-100 data-[selected]:bg-neutral-900 data-[selected]:text-white data-[disabled]:opacity-40 dark:hover:bg-neutral-800 dark:data-[selected]:bg-neutral-100 dark:data-[selected]:text-neutral-900",
  datetimePanel:
    "inline-flex flex-wrap items-start gap-3 rounded-lg border border-neutral-200 bg-white p-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-950",

  dataGrid:
    "w-full overflow-auto rounded-lg border border-neutral-200 text-sm dark:border-neutral-800",

  buttonBase:
    "inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  buttonDefault:
    "bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:opacity-90",
  buttonSecondary: "bg-[var(--color-surface-elevated)] text-[var(--color-text)] hover:opacity-90",
  buttonOutline:
    "border border-[var(--color-border)] bg-transparent text-[var(--color-text)] hover:bg-[var(--color-surface-elevated)]",
  buttonGhost: "bg-transparent text-[var(--color-text)] hover:bg-[var(--color-surface-elevated)]",
  buttonDestructive:
    "bg-[var(--color-destructive)] text-[var(--color-destructive-foreground)] hover:opacity-90",
  buttonSm: "h-8 px-3 text-xs rounded-[var(--radius-sm)]",
  buttonMd: "h-9 px-4 text-sm rounded-[var(--radius-md)]",
  buttonLg: "h-10 px-6 text-base rounded-[var(--radius-lg)]",
  buttonIcon: "h-9 w-9 p-0 rounded-[var(--radius-md)]",
  checkboxLabel:
    "inline-flex cursor-pointer items-center gap-2 text-sm select-none has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
  checkboxInput:
    "h-4 w-4 rounded border border-neutral-300 accent-neutral-900 focus-visible:outline-none focus-visible:ring-2 dark:border-neutral-700 dark:accent-neutral-100",
  radioGroup: "flex flex-col gap-2",
  radioItem:
    "inline-flex cursor-pointer items-center gap-2 text-sm select-none has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
  radioInput:
    "h-4 w-4 border border-neutral-300 accent-neutral-900 focus-visible:outline-none focus-visible:ring-2 dark:border-neutral-700 dark:accent-neutral-100",

  switchRoot:
    "inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent bg-neutral-200 transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-neutral-900 dark:bg-neutral-700 dark:data-[state=checked]:bg-neutral-100",
  switchThumb:
    "pointer-events-none block h-5 w-5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-5 dark:bg-neutral-950",
  toggleButton:
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-neutral-200 bg-transparent px-3 text-sm font-medium transition-colors hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 data-[state=on]:bg-neutral-900 data-[state=on]:text-white dark:border-neutral-800 dark:hover:bg-neutral-800 dark:data-[state=on]:bg-neutral-100 dark:data-[state=on]:text-neutral-900",
  toggleGroup:
    "inline-flex items-center gap-1 rounded-lg border border-neutral-200 p-1 dark:border-neutral-800",

  progressBar: "flex w-full flex-col gap-1.5",
  progressBarTrack:
    "relative h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800",
  progressBarIndicator: "h-full bg-neutral-900 transition-[width] duration-300 dark:bg-neutral-100",
  progressCircle: "relative inline-flex items-center justify-center",
  progressCircleTrack: "stroke-neutral-200 dark:stroke-neutral-800",
  progressCircleIndicator:
    "stroke-neutral-900 transition-[stroke-dashoffset] duration-300 dark:stroke-neutral-100",
  progressCircleLabel: "text-xs font-medium tabular-nums",
  stepper: "flex w-full flex-col gap-4",
  stepperList: "flex items-center gap-2",
  stepperStep: "flex flex-1 items-center gap-2",
  stepperTrigger:
    "inline-flex items-center gap-2 text-sm font-medium text-neutral-600 data-[active]:text-neutral-900 data-[completed]:text-neutral-900 dark:text-neutral-400 dark:data-[active]:text-neutral-100 dark:data-[completed]:text-neutral-100",
  stepperIndicator:
    "inline-flex h-7 w-7 items-center justify-center rounded-full border border-neutral-300 text-xs font-semibold data-[active]:border-neutral-900 data-[active]:bg-neutral-900 data-[active]:text-white data-[completed]:border-neutral-900 data-[completed]:bg-neutral-900 data-[completed]:text-white dark:border-neutral-700",
  stepperTitle: "text-sm font-medium",
  stepperContent: "rounded-lg border border-neutral-200 p-4 text-sm dark:border-neutral-800",

  iconSm: "h-4 w-4 shrink-0",
  iconChevron: "h-4 w-4 shrink-0 transition-transform duration-150",
};

const SEMANTIC_CLASSES: HeadlessClassMap = {
  backdrop: "zk-backdrop",
  dialogContent: "zk-dialog-content",
  dialogHeader: "zk-dialog-header",
  dialogTitle: "zk-dialog-title",
  dialogDescription: "zk-dialog-description",
  dialogFooter: "zk-dialog-footer",
  dialogClose: "zk-icon-btn zk-dialog-close",
  popoverContent: "zk-popover-content",
  tooltipContent: "zk-tooltip-content",
  menuContent: "zk-menu-content",
  menuItem: "zk-menu-item",

  alert: "zk-alert",
  alertTitle: "zk-alert-title",
  alertDescription: "zk-alert-description",
  alertClose: "zk-icon-btn zk-alert-close",
  toastRegion: "zk-toast-region",
  toastRoot: "zk-toast-root",
  toastTitle: "zk-toast-title",
  toastDescription: "zk-toast-description",
  toastClose: "zk-icon-btn zk-toast-close",

  nativeSelectRoot: "zk-native-select",
  nativeSelectControl: "zk-native-select-control",
  nativeSelectIndicator: "zk-native-select-indicator",
  selectRoot: "zk-select",
  selectTrigger: "zk-select-trigger",
  selectPopover: "zk-select-popover",
  selectItem: "zk-select-item",
  selectEmpty: "zk-select-empty",

  accordion: "zk-accordion",
  accordionItem: "zk-accordion-item",
  accordionTrigger: "zk-accordion-trigger",
  accordionContent: "zk-accordion-content",
  collapsibleTrigger: "zk-collapsible-trigger",
  collapsibleContent: "zk-collapsible-content",

  tree: "zk-tree",
  treeItem: "zk-tree-item",
  treeToggle: "zk-tree-toggle",
  treeLabel: "zk-tree-label",
  treeEmpty: "zk-tree-empty",

  input: "zk-input",
  inputSm: "zk-input--sm",
  inputMd: "zk-input--md",
  inputLg: "zk-input--lg",
  inputInvalid: "zk-input--invalid",
  otpGroup: "zk-otp-group",
  otpSlot: "zk-otp-slot",

  calendar: "zk-calendar",
  calendarHeader: "zk-calendar-header",
  calendarTitle: "zk-calendar-title",
  calendarGrid: "zk-calendar-grid",
  calendarCell: "zk-calendar-cell",
  dateInput: "zk-date-input",
  dateClear: "zk-icon-btn",
  datePanel: "zk-date-panel",
  datePanelHeader: "zk-date-panel-header",
  dateNavButton: "zk-icon-btn zk-date-nav",
  dateGrid: "zk-date-grid",
  dateCell: "zk-date-cell",
  timePanel: "zk-time-panel",
  timeOption: "zk-time-option",
  datetimePanel: "zk-datetime-panel",

  dataGrid: "zk-datagrid",

  buttonBase: "zk-button",
  buttonDefault: "zk-button--default",
  buttonSecondary: "zk-button--secondary",
  buttonOutline: "zk-button--outline",
  buttonGhost: "zk-button--ghost",
  buttonDestructive: "zk-button--destructive",
  buttonSm: "zk-button--sm",
  buttonMd: "zk-button--md",
  buttonLg: "zk-button--lg",
  buttonIcon: "zk-button--icon",
  checkboxLabel: "zk-checkbox",
  checkboxInput: "zk-checkbox-input",
  radioGroup: "zk-radio-group",
  radioItem: "zk-radio-item",
  radioInput: "zk-radio-input",

  switchRoot: "zk-switch",
  switchThumb: "zk-switch-thumb",
  toggleButton: "zk-toggle-btn",
  toggleGroup: "zk-toggle-group",

  progressBar: "zk-progress-bar",
  progressBarTrack: "zk-progress-track",
  progressBarIndicator: "zk-progress-indicator",
  progressCircle: "zk-progress-circle",
  progressCircleTrack: "zk-progress-circle-track",
  progressCircleIndicator: "zk-progress-circle-indicator",
  progressCircleLabel: "zk-progress-circle-label",
  stepper: "zk-stepper",
  stepperList: "zk-stepper-list",
  stepperStep: "zk-stepper-step",
  stepperTrigger: "zk-stepper-trigger",
  stepperIndicator: "zk-stepper-indicator",
  stepperTitle: "zk-stepper-title",
  stepperContent: "zk-stepper-content",

  iconSm: "zk-icon",
  iconChevron: "zk-icon zk-chevron",
};

export function getHeadlessClasses(mode: HeadlessCssMode): HeadlessClassMap {
  return mode === "tailwind" || mode === "unocss" ? UTILITY_CLASSES : SEMANTIC_CLASSES;
}

export function renderTailwindThemeTokens(): string {
  return `@theme {
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;
  --radius-full: 9999px;

  --color-surface: #ffffff;
  --color-surface-elevated: #f3f4f6;
  --color-border: #e5e7eb;
  --color-text: #111827;
  --color-text-muted: #6b7280;
  --color-primary: #111827;
  --color-primary-foreground: #ffffff;
  --color-destructive: #dc2626;
  --color-destructive-foreground: #ffffff;
  --color-focus-ring: #2563eb;
}

@layer base {
  @media (prefers-color-scheme: dark) {
    :root {
      --color-surface: #0a0a0a;
      --color-surface-elevated: #171717;
      --color-border: #262626;
      --color-text: #f9fafb;
      --color-text-muted: #9ca3af;
      --color-primary: #f9fafb;
      --color-primary-foreground: #0a0a0a;
      --color-destructive: #ef4444;
      --color-destructive-foreground: #0a0a0a;
      --color-focus-ring: #60a5fa;
    }
  }

  :focus-visible {
    outline: 2px solid var(--color-focus-ring);
    outline-offset: 2px;
  }
}
`;
}

export function renderVanillaCss(): string {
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

export function renderSassStylesheet(): string {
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
