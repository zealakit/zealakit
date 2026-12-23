import type { HeadlessRenderContext, RenderedHeadlessOutput } from "../types.js";
import { renderReactBaseFiles } from "./base.js";
import { renderReactChronoFiles } from "./chrono.js";
import { renderReactDatagridFiles } from "./datagrid.js";
import { renderReactDisplayFiles } from "./display.js";
import {
  renderReactBaseExtraFiles,
  renderReactNoticeExtraFiles,
  renderReactOverlayExtraFiles,
} from "./extras.js";
import { renderReactInputsFiles } from "./inputs.js";
import { renderReactNoticeFiles } from "./notice.js";
import { renderReactOverlayFiles } from "./overlay.js";

function pick(
  all: Record<string, string>,
  names: readonly string[],
  out: Record<string, string>,
): void {
  for (const name of names) {
    if (name in all) out[name] = all[name]!;
  }
}

export function renderReactHeadlessFiles(ctx: HeadlessRenderContext): RenderedHeadlessOutput {
  const { capabilities } = ctx;
  const files: Record<string, string> = {};
  const exports: string[] = [];

  if (capabilities.has("base")) {
    Object.assign(files, renderReactBaseFiles(ctx), renderReactBaseExtraFiles(ctx));
    exports.push(
      'export { Badge, type BadgeProps, type BadgeVariant } from "./badge";',
      'export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from "./button";',
      'export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";',
      'export { Checkbox, type CheckboxProps } from "./checkbox";',
      'export { FieldError, type FieldErrorProps } from "./field-error";',
      'export { Input, type InputProps } from "./input";',
      'export { RadioGroup, RadioGroupItem, type RadioGroupItemProps, type RadioGroupProps } from "./radio-group";',
      'export { Textarea, type TextareaProps } from "./textarea";',
    );
  }

  if (capabilities.has("overlay")) {
    Object.assign(files, renderReactOverlayFiles(ctx), renderReactOverlayExtraFiles(ctx));
    exports.push(
      'export { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger, Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogPortal, DialogTitle, DialogTrigger, Popover, PopoverContent, PopoverTrigger, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./overlay";',
      'export { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetPortal, SheetTitle, SheetTrigger, type SheetContentProps, type SheetSide, type SheetSize } from "./sheet";',
    );
  }

  if (capabilities.has("notice")) {
    Object.assign(files, renderReactNoticeFiles(ctx), renderReactNoticeExtraFiles(ctx));
    exports.push(
      'export { Alert, AlertClose, AlertDescription, AlertTitle, ToastClose, ToastDescription, ToastRegion, ToastRoot, ToastTitle, toast, useToasts } from "./notice";',
    );
  }

  if (
    capabilities.has("omniselect") ||
    capabilities.has("pattern-input") ||
    capabilities.has("toggle")
  ) {
    const inputs = renderReactInputsFiles(ctx);
    if (capabilities.has("omniselect")) {
      pick(inputs, ["native-select.tsx", "select.tsx"], files);
      exports.push(
        'export { NativeSelectField, NativeSelectLabel, NativeSelectOption, NativeSelectOptionGroup, type NativeSelectProps } from "./native-select";',
        'export { SelectContent, SelectEmpty, SelectGroup, SelectGroupLabel, SelectItem, SelectLabel, SelectRoot, SelectTrigger, SelectValue } from "./select";',
      );
    }
    if (capabilities.has("pattern-input")) {
      pick(inputs, ["pattern-input.tsx"], files);
      exports.push(
        'export { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot, MaskedInput, NumberInput } from "./pattern-input";',
      );
    }
    if (capabilities.has("toggle")) {
      pick(inputs, ["switch.tsx", "toggle-button.tsx"], files);
      exports.push(
        'export { Switch, SwitchThumb, useSwitch } from "./switch";',
        'export { ToggleButton, ToggleGroup, ToggleGroupItem, useToggleButton, useToggleGroup } from "./toggle-button";',
      );
    }
  }

  if (
    capabilities.has("disclosure") ||
    capabilities.has("treeview") ||
    capabilities.has("progress")
  ) {
    const display = renderReactDisplayFiles(ctx);
    if (capabilities.has("disclosure")) {
      pick(display, ["disclosure.tsx"], files);
      exports.push(
        'export { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Collapsible, CollapsibleContent, CollapsibleTrigger } from "./disclosure";',
      );
    }
    if (capabilities.has("treeview")) {
      pick(display, ["treeview.tsx"], files);
      exports.push(
        'export { TreeEmpty, TreeItem, TreeItemLabel, TreeItems, TreeItemToggle, TreeView, useTree } from "./treeview";',
      );
    }
    if (capabilities.has("progress")) {
      pick(display, ["progress-bar.tsx", "progress-circle.tsx", "stepper.tsx"], files);
      exports.push(
        'export { ProgressBar, ProgressBarIndicator, ProgressBarLabel, ProgressBarTrack, ProgressBarValueText, useProgressBar } from "./progress-bar";',
        'export { ProgressCircle, ProgressCircleIndicator, ProgressCircleLabel, ProgressCircleRing, ProgressCircleTrack, ProgressCircleValueText, useProgressCircle } from "./progress-circle";',
        'export { Stepper, StepperContent, StepperDescription, StepperIndicator, StepperList, StepperNextTrigger, StepperPrevTrigger, StepperResetTrigger, StepperSeparator, StepperStep, StepperTitle, StepperTrigger, useStepper } from "./stepper";',
      );
    }
  }

  if (capabilities.has("chrono")) {
    Object.assign(files, renderReactChronoFiles(ctx));
    exports.push(
      'export { Calendar, CalendarCell, CalendarMonthGrid, CalendarNextButton, CalendarPrevButton, CalendarTitle, CalendarTodayButton, CalendarViewButton, CalendarWeekdayHeader, MiniCalendar, MiniCalendarCell, MiniCalendarGrid, MiniCalendarNextButton, MiniCalendarPrevButton, MiniCalendarTitle, MiniCalendarWeekdayHeader } from "./calendar";',
      'export { DatePicker, DatePickerContent, DatePickerInput, DatePickerPanel, DatePickerRoot, DatePickerTrigger, DateRangePicker, DateRangePickerContent, DateRangePickerInput, DateRangePickerPanel, DateRangePickerRoot, DateRangePickerTrigger } from "./date-picker";',
      'export { DateTimePicker, DateTimePickerContent, DateTimePickerInput, DateTimePickerPanel, DateTimePickerRoot, DateTimePickerTrigger, DateTimeRangePicker, DateTimeRangePickerContent, DateTimeRangePickerInput, DateTimeRangePickerPanel, DateTimeRangePickerRoot, DateTimeRangePickerTrigger } from "./datetime-picker";',
      'export { TimePicker, TimePickerContent, TimePickerInput, TimePickerPanel, TimePickerRoot, TimePickerTrigger, TimeRangePicker, TimeRangePickerContent, TimeRangePickerInput, TimeRangePickerPanel, TimeRangePickerRoot, TimeRangePickerTrigger } from "./time-picker";',
    );
  }

  if (capabilities.has("datagrid")) {
    Object.assign(files, renderReactDatagridFiles(ctx));
    exports.push('export { createDataGrid, DataGrid } from "./datagrid";');
  }

  exports.sort();
  return { files, exports };
}
