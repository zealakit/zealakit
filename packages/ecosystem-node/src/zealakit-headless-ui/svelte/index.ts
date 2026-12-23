import type { HeadlessRenderContext, RenderedHeadlessOutput } from "../types.js";
import { renderSvelteBaseFiles } from "./base.js";
import { renderSvelteChronoFiles } from "./chrono.js";
import { renderSvelteDatagridFiles } from "./datagrid.js";
import { renderSvelteDisplayFiles } from "./display.js";
import {
  renderSvelteBaseExtraFiles,
  renderSvelteNoticeExtraFiles,
  renderSvelteOverlayExtraFiles,
} from "./extras.js";
import { renderSvelteInputsFiles } from "./inputs.js";
import { renderSvelteNoticeFiles } from "./notice.js";
import { renderSvelteOverlayFiles } from "./overlay.js";

function pick(
  all: Record<string, string>,
  names: readonly string[],
  out: Record<string, string>,
): void {
  for (const name of names) {
    if (name in all) out[name] = all[name]!;
  }
}

export function renderSvelteHeadlessFiles(ctx: HeadlessRenderContext): RenderedHeadlessOutput {
  const { capabilities } = ctx;
  const files: Record<string, string> = {};
  const exports: string[] = [];

  if (capabilities.has("base")) {
    Object.assign(files, renderSvelteBaseFiles(ctx), renderSvelteBaseExtraFiles(ctx));
    exports.push(
      'export { default as Badge } from "./badge.svelte";',
      'export { default as Button } from "./button.svelte";',
      'export { default as Card } from "./card.svelte";',
      'export { default as Checkbox } from "./checkbox.svelte";',
      'export { default as FieldError } from "./field-error.svelte";',
      'export { default as Input } from "./input.svelte";',
      'export { default as RadioGroup } from "./radio-group.svelte";',
      'export { default as Textarea } from "./textarea.svelte";',
    );
  }

  if (capabilities.has("overlay")) {
    Object.assign(files, renderSvelteOverlayFiles(ctx), renderSvelteOverlayExtraFiles(ctx));
    exports.push(
      'export { default as Dialog } from "./dialog.svelte";',
      'export { default as OverlayDialog } from "./overlay-dialog.svelte";',
      'export { default as Sheet } from "./sheet.svelte";',
    );
  }

  if (capabilities.has("notice")) {
    Object.assign(files, renderSvelteNoticeFiles(ctx), renderSvelteNoticeExtraFiles());
    exports.push(
      'export { default as NoticeAlert } from "./notice-alert.svelte";',
      'export { default as NoticeToaster } from "./notice-toaster.svelte";',
      'export { default as Toast } from "./toast.svelte";',
      'export { toast, useToasts } from "@zealakit/notice-svelte";',
    );
  }

  if (
    capabilities.has("omniselect") ||
    capabilities.has("pattern-input") ||
    capabilities.has("toggle")
  ) {
    const inputs = renderSvelteInputsFiles(ctx);
    if (capabilities.has("omniselect")) {
      pick(inputs, ["native-select.svelte", "select.svelte"], files);
      exports.push(
        'export { default as NativeSelectField } from "./native-select.svelte";',
        'export { default as SelectField } from "./select.svelte";',
      );
    }
    if (capabilities.has("pattern-input")) {
      pick(inputs, ["pattern-input.svelte"], files);
      exports.push('export { default as PatternInputField } from "./pattern-input.svelte";');
    }
    if (capabilities.has("toggle")) {
      pick(inputs, ["switch.svelte", "toggle-button.svelte"], files);
      exports.push(
        'export { default as SwitchField } from "./switch.svelte";',
        'export { default as ToggleButtonField } from "./toggle-button.svelte";',
      );
    }
  }

  if (
    capabilities.has("disclosure") ||
    capabilities.has("treeview") ||
    capabilities.has("progress")
  ) {
    const display = renderSvelteDisplayFiles(ctx);
    if (capabilities.has("disclosure")) {
      pick(display, ["disclosure-accordion.svelte"], files);
      exports.push(
        'export { default as DisclosureAccordion } from "./disclosure-accordion.svelte";',
      );
    }
    if (capabilities.has("treeview")) {
      pick(display, ["treeview.svelte"], files);
      exports.push(
        'export { default as TreeView } from "./treeview.svelte";',
        'export { createTree } from "@zealakit/treeview-svelte";',
      );
    }
    if (capabilities.has("progress")) {
      pick(display, ["progress-bar.svelte", "progress-circle.svelte", "stepper.svelte"], files);
      exports.push(
        'export { default as ProgressBarField } from "./progress-bar.svelte";',
        'export { default as ProgressCircleField } from "./progress-circle.svelte";',
        'export { default as StepperField } from "./stepper.svelte";',
      );
    }
  }

  if (capabilities.has("chrono")) {
    Object.assign(files, renderSvelteChronoFiles(ctx));
    exports.push(
      'export { default as CalendarView } from "./calendar.svelte";',
      'export { default as DatePickerField } from "./date-picker.svelte";',
      'export { default as DateTimePickerField } from "./datetime-picker.svelte";',
      'export { default as TimePickerField } from "./time-picker.svelte";',
    );
  }

  if (capabilities.has("datagrid")) {
    Object.assign(files, renderSvelteDatagridFiles(ctx));
    exports.push(
      'export { default as DataGridView } from "./datagrid.svelte";',
      'export { createDataGrid } from "@zealakit/datagrid-svelte";',
    );
  }

  exports.sort();
  return { files, exports };
}
