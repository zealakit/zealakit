import type { HeadlessCssMode } from "../types.js";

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
  // Base additions (Plan 33)
  buttonLink: string;
  textarea: string;
  badgeBase: string;
  badgeDefault: string;
  badgeSecondary: string;
  badgeDestructive: string;
  badgeOutline: string;
  card: string;
  cardHeader: string;
  cardTitle: string;
  cardDescription: string;
  cardContent: string;
  cardFooter: string;
  fieldError: string;
  // Sheet (side-panel Dialog variant on @zealakit/overlay)
  sheetBase: string;
  sheetRight: string;
  sheetLeft: string;
  sheetTop: string;
  sheetBottom: string;
  sheetSm: string;
  sheetMd: string;
  sheetLg: string;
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
  buttonLink: "text-(--color-primary) underline-offset-4 hover:underline",
  textarea:
    "flex min-h-20 w-full resize-y rounded-(--radius-md) border border-(--color-border) bg-(--color-surface) px-3 py-2 text-sm text-(--color-text) placeholder:text-(--color-text-muted) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) aria-[invalid=true]:border-(--color-destructive) disabled:cursor-not-allowed disabled:opacity-50",
  badgeBase:
    "inline-flex items-center rounded-(--radius-full) border px-2.5 py-0.5 text-xs font-medium transition-colors",
  badgeDefault: "border-transparent bg-(--color-primary) text-(--color-primary-foreground)",
  badgeSecondary: "border-transparent bg-(--color-surface-elevated) text-(--color-text)",
  badgeDestructive:
    "border-transparent bg-(--color-destructive) text-(--color-destructive-foreground)",
  badgeOutline: "border-(--color-border) text-(--color-text)",
  card: "rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) text-(--color-text) shadow-sm",
  cardHeader: "flex flex-col space-y-1.5 p-6",
  cardTitle: "text-lg font-semibold leading-none tracking-tight",
  cardDescription: "text-sm text-(--color-text-muted)",
  cardContent: "p-6 pt-0",
  cardFooter: "flex items-center p-6 pt-0",
  fieldError: "text-xs font-medium text-(--color-destructive)",
  sheetBase:
    "fixed z-50 flex flex-col gap-4 border border-(--color-border) bg-(--color-surface) p-6 text-(--color-text) shadow-lg transition-transform duration-200",
  sheetRight: "inset-y-0 right-0 h-full border-l",
  sheetLeft: "inset-y-0 left-0 h-full border-r",
  sheetTop: "inset-x-0 top-0 w-full border-b",
  sheetBottom: "inset-x-0 bottom-0 w-full border-t",
  sheetSm: "w-full max-w-xs",
  sheetMd: "w-full max-w-md",
  sheetLg: "w-full max-w-lg",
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
  buttonLink: "zk-button--link",
  textarea: "zk-textarea",
  badgeBase: "zk-badge",
  badgeDefault: "zk-badge--default",
  badgeSecondary: "zk-badge--secondary",
  badgeDestructive: "zk-badge--destructive",
  badgeOutline: "zk-badge--outline",
  card: "zk-card",
  cardHeader: "zk-card-header",
  cardTitle: "zk-card-title",
  cardDescription: "zk-card-description",
  cardContent: "zk-card-content",
  cardFooter: "zk-card-footer",
  fieldError: "zk-field-error",
  sheetBase: "zk-sheet",
  sheetRight: "zk-sheet--right",
  sheetLeft: "zk-sheet--left",
  sheetTop: "zk-sheet--top",
  sheetBottom: "zk-sheet--bottom",
  sheetSm: "zk-sheet--sm",
  sheetMd: "zk-sheet--md",
  sheetLg: "zk-sheet--lg",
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
