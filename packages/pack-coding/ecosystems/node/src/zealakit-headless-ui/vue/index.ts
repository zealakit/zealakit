import type { HeadlessRenderContext, RenderedHeadlessOutput } from "../types.js";
import { renderVueBaseFiles } from "./base.js";
import { renderVueChronoFiles } from "./chrono.js";
import { renderVueDatagridFiles } from "./datagrid.js";
import { renderVueDisplayFiles } from "./display.js";
import {
  renderVueBaseExtraFiles,
  renderVueNoticeExtraFiles,
  renderVueOverlayExtraFiles,
} from "./extras.js";
import { renderVueInputsFiles } from "./inputs.js";
import { renderVueNoticeFiles } from "./notice.js";
import { renderVueOverlayFiles } from "./overlay.js";

function pick(
  all: Record<string, string>,
  names: readonly string[],
  out: Record<string, string>,
): void {
  for (const name of names) {
    if (name in all) out[name] = all[name]!;
  }
}

export function renderVueHeadlessFiles(ctx: HeadlessRenderContext): RenderedHeadlessOutput {
  const { capabilities } = ctx;
  const files: Record<string, string> = {};
  const exports: string[] = [];

  if (capabilities.has("base")) {
    Object.assign(files, renderVueBaseFiles(ctx), renderVueBaseExtraFiles(ctx));
    exports.push(
      'export { default as Badge } from "./badge.vue";',
      'export { default as Button } from "./button.vue";',
      'export { default as Card } from "./card.vue";',
      'export { default as Checkbox } from "./checkbox.vue";',
      'export { default as FieldError } from "./field-error.vue";',
      'export { default as Input } from "./input.vue";',
      'export { default as RadioGroup } from "./radio-group.vue";',
      'export { default as Textarea } from "./textarea.vue";',
    );
  }

  if (capabilities.has("overlay")) {
    Object.assign(files, renderVueOverlayFiles(ctx), renderVueOverlayExtraFiles(ctx));
    exports.push(
      'export { default as Dialog } from "./dialog.vue";',
      'export { default as OverlayDialog } from "./overlay-dialog.vue";',
      'export { default as Sheet } from "./sheet.vue";',
    );
  }

  if (capabilities.has("notice")) {
    Object.assign(files, renderVueNoticeFiles(ctx), renderVueNoticeExtraFiles());
    exports.push(
      'export { default as NoticeAlert } from "./notice-alert.vue";',
      'export { default as NoticeToaster } from "./notice-toaster.vue";',
      'export { default as Toast } from "./toast.vue";',
      'export { toast, useToasts } from "@zealakit/notice-vue";',
    );
  }

  if (
    capabilities.has("omniselect") ||
    capabilities.has("pattern-input") ||
    capabilities.has("toggle")
  ) {
    const inputs = renderVueInputsFiles(ctx);
    if (capabilities.has("omniselect")) {
      pick(inputs, ["native-select.vue", "select.vue"], files);
      exports.push(
        'export { default as NativeSelectField } from "./native-select.vue";',
        'export { default as SelectField } from "./select.vue";',
      );
    }
    if (capabilities.has("pattern-input")) {
      pick(inputs, ["pattern-input.vue"], files);
      exports.push('export { default as PatternInputField } from "./pattern-input.vue";');
    }
    if (capabilities.has("toggle")) {
      pick(inputs, ["switch.vue", "toggle-button.vue"], files);
      exports.push(
        'export { default as SwitchField } from "./switch.vue";',
        'export { default as ToggleButtonField } from "./toggle-button.vue";',
      );
    }
  }

  if (
    capabilities.has("disclosure") ||
    capabilities.has("treeview") ||
    capabilities.has("progress")
  ) {
    const display = renderVueDisplayFiles(ctx);
    if (capabilities.has("disclosure")) {
      pick(display, ["disclosure-accordion.vue"], files);
      exports.push('export { default as DisclosureAccordion } from "./disclosure-accordion.vue";');
    }
    if (capabilities.has("treeview")) {
      pick(display, ["treeview.vue"], files);
      exports.push(
        'export { default as TreeView } from "./treeview.vue";',
        'export { useTree } from "@zealakit/treeview-vue";',
      );
    }
    if (capabilities.has("progress")) {
      pick(display, ["progress-bar.vue", "progress-circle.vue", "stepper.vue"], files);
      exports.push(
        'export { default as ProgressBarField } from "./progress-bar.vue";',
        'export { default as ProgressCircleField } from "./progress-circle.vue";',
        'export { default as StepperField } from "./stepper.vue";',
      );
    }
  }

  if (capabilities.has("chrono")) {
    Object.assign(files, renderVueChronoFiles(ctx));
    exports.push(
      'export { default as CalendarView } from "./calendar.vue";',
      'export { default as DatePickerField } from "./date-picker.vue";',
      'export { default as DateTimePickerField } from "./datetime-picker.vue";',
      'export { default as TimePickerField } from "./time-picker.vue";',
    );
  }

  if (capabilities.has("datagrid")) {
    Object.assign(files, renderVueDatagridFiles(ctx));
    exports.push(
      'export { default as DataGridView } from "./datagrid.vue";',
      'export { createDataGrid } from "@zealakit/datagrid-vue";',
    );
  }

  exports.sort();
  return { files, exports };
}
