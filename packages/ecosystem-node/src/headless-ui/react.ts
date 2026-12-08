import { getHeadlessClasses, type HeadlessCssMode, stylesheetFilename } from "./styles.js";

function cxHelper(): string {
  return `function joinClasses(...parts: Array<string | undefined | false | null>): string {
  return parts.filter(Boolean).join(" ");
}`;
}

export function renderReactHeadlessFiles(
  mode: HeadlessCssMode,
  useClient: boolean,
): Record<string, string> {
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";

  return {
    "button.tsx": `${clientDirective}${styleImport}import type { ButtonHTMLAttributes } from "react";

${cxHelper()}

export type ButtonVariant = "default" | "outline" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  default: "${c.buttonDefault}",
  outline: "${c.buttonOutline}",
  ghost: "${c.buttonGhost}",
  destructive: "${c.buttonDestructive}",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "${c.buttonSm}",
  md: "${c.buttonMd}",
  lg: "${c.buttonLg}",
};

export function Button({
  type = "button",
  variant = "default",
  size = "md",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={joinClasses("${c.buttonBase}", VARIANT_CLASSES[variant], SIZE_CLASSES[size], className)}
      {...props}
    />
  );
}
`,

    "input.tsx": `${clientDirective}${styleImport}import type { InputHTMLAttributes } from "react";

${cxHelper()}

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: InputProps) {
  return <input className={joinClasses("${c.input}", className)} {...props} />;
}
`,

    "checkbox.tsx": `${clientDirective}${styleImport}import type { InputHTMLAttributes, ReactNode } from "react";

${cxHelper()}

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: ReactNode;
};

export function Checkbox({ label, className, ...props }: CheckboxProps) {
  return (
    <label className={joinClasses("${c.checkboxLabel}", className)}>
      <input type="checkbox" className="${c.checkboxInput}" {...props} />
      {label ? <span>{label}</span> : null}
    </label>
  );
}
`,

    "radio-group.tsx": `${clientDirective}${styleImport}import { useId, type InputHTMLAttributes, type ReactNode } from "react";

${cxHelper()}

export type RadioGroupProps = {
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  children?: ReactNode;
};

export type RadioGroupItemProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: ReactNode;
};

export function RadioGroup({
  name,
  className,
  children,
}: RadioGroupProps) {
  const generatedName = useId();
  return (
    <div role="radiogroup" data-name={name ?? generatedName} className={joinClasses("${c.radioGroup}", className)}>
      {children}
    </div>
  );
}

export function RadioGroupItem({ label, className, ...props }: RadioGroupItemProps) {
  return (
    <label className={joinClasses("${c.radioItem}", className)}>
      <input type="radio" className="${c.radioInput}" {...props} />
      {label ? <span>{label}</span> : null}
    </label>
  );
}
`,

    "overlay.tsx": `${clientDirective}${styleImport}import {
  ContextMenu,
  ContextMenuContent as PrimitiveContextMenuContent,
  type ContextMenuContentProps,
  ContextMenuItem as PrimitiveContextMenuItem,
  type ContextMenuItemProps,
  ContextMenuTrigger,
  Dialog,
  DialogBackdrop as PrimitiveDialogBackdrop,
  type DialogBackdropProps,
  DialogClose,
  DialogContent as PrimitiveDialogContent,
  type DialogContentProps,
  DialogDescription as PrimitiveDialogDescription,
  type DialogDescriptionProps,
  DialogFooter as PrimitiveDialogFooter,
  type DialogFooterProps,
  DialogHeader as PrimitiveDialogHeader,
  type DialogHeaderProps,
  DialogPortal,
  DialogTitle as PrimitiveDialogTitle,
  type DialogTitleProps,
  DialogTrigger,
  Popover,
  PopoverContent as PrimitivePopoverContent,
  type PopoverContentProps,
  PopoverTrigger,
  Tooltip,
  TooltipContent as PrimitiveTooltipContent,
  type TooltipContentProps,
  TooltipProvider,
  TooltipTrigger,
} from "@zealakit/overlay-react";
import { X } from "lucide-react";

${cxHelper()}

export function DialogBackdrop({ className, ...props }: DialogBackdropProps) {
  return <PrimitiveDialogBackdrop className={joinClasses("${c.backdrop}", className)} {...props} />;
}

export function DialogContent({ className, children, ...props }: DialogContentProps) {
  return (
    <DialogPortal>
      <DialogBackdrop />
      <PrimitiveDialogContent className={joinClasses("${c.dialogContent}", className)} {...props}>
        {children}
        <DialogClose aria-label="Close" className="${c.dialogClose}">
          <X className="${c.iconSm}" aria-hidden="true" />
        </DialogClose>
      </PrimitiveDialogContent>
    </DialogPortal>
  );
}

export function DialogHeader({ className, ...props }: DialogHeaderProps) {
  return <PrimitiveDialogHeader className={joinClasses("${c.dialogHeader}", className)} {...props} />;
}

export function DialogTitle({ className, ...props }: DialogTitleProps) {
  return <PrimitiveDialogTitle className={joinClasses("${c.dialogTitle}", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: DialogDescriptionProps) {
  return (
    <PrimitiveDialogDescription
      className={joinClasses("${c.dialogDescription}", className)}
      {...props}
    />
  );
}

export function DialogFooter({ className, ...props }: DialogFooterProps) {
  return <PrimitiveDialogFooter className={joinClasses("${c.dialogFooter}", className)} {...props} />;
}

export function PopoverContent({ className, ...props }: PopoverContentProps) {
  return <PrimitivePopoverContent className={joinClasses("${c.popoverContent}", className)} {...props} />;
}

export function TooltipContent({ className, ...props }: TooltipContentProps) {
  return <PrimitiveTooltipContent className={joinClasses("${c.tooltipContent}", className)} {...props} />;
}

export function ContextMenuContent({ className, ...props }: ContextMenuContentProps) {
  return <PrimitiveContextMenuContent className={joinClasses("${c.menuContent}", className)} {...props} />;
}

export function ContextMenuItem({ className, ...props }: ContextMenuItemProps) {
  return <PrimitiveContextMenuItem className={joinClasses("${c.menuItem}", className)} {...props} />;
}

export {
  ContextMenu,
  ContextMenuTrigger,
  Dialog,
  DialogClose,
  DialogPortal,
  DialogTrigger,
  Popover,
  PopoverTrigger,
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
};
`,

    "notice.tsx": `${clientDirective}${styleImport}import {
  AlertClose as PrimitiveAlertClose,
  type AlertCloseProps,
  AlertDescription as PrimitiveAlertDescription,
  type AlertDescriptionProps,
  AlertRoot as PrimitiveAlertRoot,
  type AlertRootProps,
  AlertTitle as PrimitiveAlertTitle,
  type AlertTitleProps,
  ToastClose as PrimitiveToastClose,
  type ToastCloseProps,
  ToastDescription as PrimitiveToastDescription,
  type ToastDescriptionProps,
  ToastRegion as PrimitiveToastRegion,
  type ToastRegionProps,
  ToastRoot as PrimitiveToastRoot,
  type ToastRootProps,
  ToastTitle as PrimitiveToastTitle,
  type ToastTitleProps,
  toast,
  useToasts,
} from "@zealakit/notice-react";
import { Info, X } from "lucide-react";

${cxHelper()}

// Alert and Toast stay decoupled from @zealakit/overlay.
export function Alert({ className, children, ...props }: AlertRootProps) {
  return (
    <PrimitiveAlertRoot className={joinClasses("${c.alert}", className)} {...props}>
      <Info className="${c.iconSm}" aria-hidden="true" />
      <div>{children}</div>
    </PrimitiveAlertRoot>
  );
}

export function AlertTitle({ className, ...props }: AlertTitleProps) {
  return <PrimitiveAlertTitle className={joinClasses("${c.alertTitle}", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: AlertDescriptionProps) {
  return (
    <PrimitiveAlertDescription
      className={joinClasses("${c.alertDescription}", className)}
      {...props}
    />
  );
}

export function AlertClose({ className, children, ...props }: AlertCloseProps) {
  return (
    <PrimitiveAlertClose
      aria-label="Dismiss alert"
      className={joinClasses("${c.alertClose}", className)}
      {...props}
    >
      {children ?? <X className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveAlertClose>
  );
}

export function ToastRegion({ className, ...props }: ToastRegionProps) {
  return <PrimitiveToastRegion className={joinClasses("${c.toastRegion}", className)} {...props} />;
}

export function ToastRoot({ className, ...props }: ToastRootProps) {
  return <PrimitiveToastRoot className={joinClasses("${c.toastRoot}", className)} {...props} />;
}

export function ToastTitle({ className, ...props }: ToastTitleProps) {
  return <PrimitiveToastTitle className={joinClasses("${c.toastTitle}", className)} {...props} />;
}

export function ToastDescription({ className, ...props }: ToastDescriptionProps) {
  return (
    <PrimitiveToastDescription
      className={joinClasses("${c.toastDescription}", className)}
      {...props}
    />
  );
}

export function ToastClose({ className, children, ...props }: ToastCloseProps) {
  return (
    <PrimitiveToastClose
      aria-label="Dismiss notification"
      className={joinClasses("${c.toastClose}", className)}
      {...props}
    >
      {children ?? <X className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveToastClose>
  );
}

export { toast, useToasts };
`,

    "native-select.tsx": `${clientDirective}${styleImport}import { NativeSelect, type NativeSelectRootProps } from "@zealakit/omniselect-react/native";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

${cxHelper()}

// NativeSelect stays separate from the custom Select entrypoint.
export type NativeSelectProps<T = unknown> = NativeSelectRootProps<T> & {
  className?: string;
  children?: ReactNode;
};

export function NativeSelectField<T = unknown>({
  className,
  children,
  ...props
}: NativeSelectProps<T>) {
  return (
    <div className={joinClasses("${c.nativeSelectRoot}", className)}>
      <NativeSelect.Root {...props}>
        <NativeSelect.Control className="${c.nativeSelectControl}">{children}</NativeSelect.Control>
        <NativeSelect.Indicator className="${c.nativeSelectIndicator}">
          <ChevronDown className="${c.iconSm}" aria-hidden="true" />
        </NativeSelect.Indicator>
      </NativeSelect.Root>
    </div>
  );
}

export const NativeSelectOption = NativeSelect.Option;
export const NativeSelectOptionGroup = NativeSelect.OptionGroup;
export const NativeSelectLabel = NativeSelect.Label;
`,

    "select.tsx": `${clientDirective}${styleImport}import { Select, type SelectRootProps } from "@zealakit/omniselect-react/select";
import { Check, ChevronDown } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

${cxHelper()}

export function SelectRoot<T = unknown>(props: SelectRootProps<T>) {
  return <Select.Root {...props} />;
}

export function SelectTrigger({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof Select.Trigger>) {
  return (
    <Select.Trigger className={joinClasses("${c.selectTrigger}", className)} {...props}>
      {children}
      <Select.Indicator>
        <ChevronDown className="${c.iconSm}" aria-hidden="true" />
      </Select.Indicator>
    </Select.Trigger>
  );
}

export function SelectContent({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof Select.Popover>) {
  return (
    <Select.Popover className={joinClasses("${c.selectPopover}", className)} {...props}>
      <Select.List>{children}</Select.List>
    </Select.Popover>
  );
}

export function SelectItem({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof Select.Item>) {
  return (
    <Select.Item className={joinClasses("${c.selectItem}", className)} {...props}>
      <span>{children}</span>
      <Select.ItemIndicator>
        <Check className="${c.iconSm}" aria-hidden="true" />
      </Select.ItemIndicator>
    </Select.Item>
  );
}

export function SelectEmpty({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof Select.Empty>) {
  return <Select.Empty className={joinClasses("${c.selectEmpty}", className)} {...props} />;
}

export const SelectValue = Select.Value;
export const SelectLabel = Select.Label;
export const SelectGroup = Select.Group;
export const SelectGroupLabel = Select.GroupLabel;
`,

    "disclosure.tsx": `${clientDirective}${styleImport}import {
  Accordion as PrimitiveAccordion,
  AccordionContent as PrimitiveAccordionContent,
  type AccordionContentProps,
  AccordionItem as PrimitiveAccordionItem,
  type AccordionItemProps,
  type AccordionProps,
  AccordionTrigger as PrimitiveAccordionTrigger,
  type AccordionTriggerProps,
  Collapsible,
  CollapsibleContent as PrimitiveCollapsibleContent,
  type CollapsibleContentProps,
  CollapsibleTrigger as PrimitiveCollapsibleTrigger,
  type CollapsibleTriggerProps,
} from "@zealakit/disclosure-react";
import { ChevronDown } from "lucide-react";

${cxHelper()}

export function Accordion({ className, ...props }: AccordionProps) {
  return <PrimitiveAccordion className={joinClasses("${c.accordion}", className)} {...props} />;
}

export function AccordionItem({ className, ...props }: AccordionItemProps) {
  return <PrimitiveAccordionItem className={joinClasses("${c.accordionItem}", className)} {...props} />;
}

export function AccordionTrigger({ className, children, ...props }: AccordionTriggerProps) {
  return (
    <PrimitiveAccordionTrigger
      className={joinClasses("${c.accordionTrigger}", className)}
      {...props}
    >
      <span>{children}</span>
      <ChevronDown className="${c.iconChevron}" aria-hidden="true" />
    </PrimitiveAccordionTrigger>
  );
}

export function AccordionContent({ className, ...props }: AccordionContentProps) {
  return (
    <PrimitiveAccordionContent
      className={joinClasses("${c.accordionContent}", className)}
      {...props}
    />
  );
}

export function CollapsibleTrigger({ className, children, ...props }: CollapsibleTriggerProps) {
  return (
    <PrimitiveCollapsibleTrigger
      className={joinClasses("${c.collapsibleTrigger}", className)}
      {...props}
    >
      <span>{children}</span>
      <ChevronDown className="${c.iconChevron}" aria-hidden="true" />
    </PrimitiveCollapsibleTrigger>
  );
}

export function CollapsibleContent({ className, ...props }: CollapsibleContentProps) {
  return (
    <PrimitiveCollapsibleContent
      className={joinClasses("${c.collapsibleContent}", className)}
      {...props}
    />
  );
}

export { Collapsible };
`,

    "treeview.tsx": `${clientDirective}${styleImport}import {
  Tree as PrimitiveTree,
  TreeEmpty as PrimitiveTreeEmpty,
  TreeItem as PrimitiveTreeItem,
  TreeItemLabel as PrimitiveTreeItemLabel,
  type TreeItemProps,
  TreeItems,
  TreeItemToggle as PrimitiveTreeItemToggle,
  type TreeProps,
  useTree,
} from "@zealakit/treeview-react";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

${cxHelper()}

export function TreeView<T = unknown>({ className, ...props }: TreeProps<T>) {
  return <PrimitiveTree className={joinClasses("${c.tree}", className)} {...props} />;
}

export function TreeItem<T = unknown>({
  className,
  children,
  ...props
}: TreeItemProps<T> & { className?: string }) {
  return (
    <PrimitiveTreeItem asChild {...props}>
      <div className={joinClasses("${c.treeItem}", className)}>{children}</div>
    </PrimitiveTreeItem>
  );
}

export function TreeItemToggle({
  className,
  children,
  ...props
}: {
  asChild?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <PrimitiveTreeItemToggle asChild {...props}>
      <button type="button" className={joinClasses("${c.treeToggle}", className)}>
        {children ?? <ChevronRight className="${c.iconChevron}" aria-hidden="true" />}
      </button>
    </PrimitiveTreeItemToggle>
  );
}

export function TreeItemLabel({
  className,
  children,
  ...props
}: {
  asChild?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <PrimitiveTreeItemLabel asChild {...props}>
      <span className={joinClasses("${c.treeLabel}", className)}>{children}</span>
    </PrimitiveTreeItemLabel>
  );
}

export function TreeEmpty({
  className,
  children,
  ...props
}: {
  asChild?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <PrimitiveTreeEmpty asChild {...props}>
      <div className={joinClasses("${c.treeEmpty}", className)}>{children}</div>
    </PrimitiveTreeEmpty>
  );
}

export { TreeItems, useTree };
`,

    "pattern-input.tsx": `${clientDirective}${styleImport}import {
  InputOTP,
  InputOTPGroup as PrimitiveInputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot as PrimitiveInputOTPSlot,
  MaskedInput as PrimitiveMaskedInput,
  type MaskedInputComponentProps,
  NumberInput as PrimitiveNumberInput,
  type NumberInputComponentProps,
} from "@zealakit/pattern-input-react";
import type { ComponentPropsWithoutRef } from "react";

${cxHelper()}

export function MaskedInput({ className, ...props }: MaskedInputComponentProps) {
  return <PrimitiveMaskedInput className={joinClasses("${c.input}", className)} {...props} />;
}

export function NumberInput({ className, ...props }: NumberInputComponentProps) {
  return <PrimitiveNumberInput className={joinClasses("${c.input}", className)} {...props} />;
}

export function InputOTPGroup({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveInputOTPGroup>) {
  return <PrimitiveInputOTPGroup className={joinClasses("${c.otpGroup}", className)} {...props} />;
}

export function InputOTPSlot({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveInputOTPSlot>) {
  return <PrimitiveInputOTPSlot className={joinClasses("${c.otpSlot}", className)} {...props} />;
}

export { InputOTP, InputOTPSeparator };
`,

    "calendar.tsx": `${clientDirective}${styleImport}import {
  Calendar as PrimitiveCalendar,
  CalendarCell as PrimitiveCalendarCell,
  CalendarMonthGrid as PrimitiveCalendarMonthGrid,
  CalendarNextButton as PrimitiveCalendarNextButton,
  CalendarPrevButton as PrimitiveCalendarPrevButton,
  CalendarTitle as PrimitiveCalendarTitle,
  CalendarTodayButton,
  CalendarViewButton,
  CalendarWeekdayHeader,
  MiniCalendar as PrimitiveMiniCalendar,
  MiniCalendarCell,
  MiniCalendarGrid,
  MiniCalendarNextButton as PrimitiveMiniCalendarNextButton,
  MiniCalendarPrevButton as PrimitiveMiniCalendarPrevButton,
  MiniCalendarTitle,
  MiniCalendarWeekdayHeader,
} from "@zealakit/chrono-react/calendar";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

${cxHelper()}

export function Calendar({ className, ...props }: ComponentPropsWithoutRef<typeof PrimitiveCalendar>) {
  return <PrimitiveCalendar className={joinClasses("${c.calendar}", className)} {...props} />;
}

export function CalendarTitle({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveCalendarTitle>) {
  return (
    <PrimitiveCalendarTitle className={joinClasses("${c.calendarTitle}", className)} {...props} />
  );
}

export function CalendarPrevButton({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveCalendarPrevButton>) {
  return (
    <PrimitiveCalendarPrevButton
      aria-label="Previous period"
      className={joinClasses("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <ChevronLeft className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveCalendarPrevButton>
  );
}

export function CalendarNextButton({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveCalendarNextButton>) {
  return (
    <PrimitiveCalendarNextButton
      aria-label="Next period"
      className={joinClasses("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <ChevronRight className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveCalendarNextButton>
  );
}

export function CalendarMonthGrid({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveCalendarMonthGrid>) {
  return (
    <PrimitiveCalendarMonthGrid className={joinClasses("${c.calendarGrid}", className)} {...props} />
  );
}

export function CalendarCell({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveCalendarCell>) {
  return (
    <PrimitiveCalendarCell className={joinClasses("${c.calendarCell}", className)} {...props} />
  );
}

export function MiniCalendar({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveMiniCalendar>) {
  return <PrimitiveMiniCalendar className={joinClasses("${c.datePanel}", className)} {...props} />;
}

export function MiniCalendarPrevButton({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveMiniCalendarPrevButton>) {
  return (
    <PrimitiveMiniCalendarPrevButton
      aria-label="Previous month"
      className={joinClasses("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <ChevronLeft className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveMiniCalendarPrevButton>
  );
}

export function MiniCalendarNextButton({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveMiniCalendarNextButton>) {
  return (
    <PrimitiveMiniCalendarNextButton
      aria-label="Next month"
      className={joinClasses("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <ChevronRight className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveMiniCalendarNextButton>
  );
}

export {
  CalendarTodayButton,
  CalendarViewButton,
  CalendarWeekdayHeader,
  MiniCalendarCell,
  MiniCalendarGrid,
  MiniCalendarTitle,
  MiniCalendarWeekdayHeader,
};
`,

    "date-picker.tsx": `${clientDirective}${styleImport}import {
  DatePicker,
  DatePickerContent as PrimitiveDatePickerContent,
  DatePickerInput as PrimitiveDatePickerInput,
  DatePickerTrigger as PrimitiveDatePickerTrigger,
  DateRangePicker,
  DateRangePickerContent as PrimitiveDateRangePickerContent,
  DateRangePickerInput as PrimitiveDateRangePickerInput,
  DateRangePickerTrigger as PrimitiveDateRangePickerTrigger,
  type PickerContentProps,
  type PickerTriggerProps,
} from "@zealakit/chrono-picker-react";
import { Calendar as CalendarIcon } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

${cxHelper()}

export function DatePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDatePickerInput>) {
  return <PrimitiveDatePickerInput className={joinClasses("${c.dateInput}", className)} {...props} />;
}

export function DatePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveDatePickerTrigger
      aria-label="Open date picker"
      className={joinClasses("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <CalendarIcon className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveDatePickerTrigger>
  );
}

export function DatePickerContent({ className, ...props }: PickerContentProps) {
  return <PrimitiveDatePickerContent className={joinClasses("${c.datePanel}", className)} {...props} />;
}

export function DateRangePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDateRangePickerInput>) {
  return (
    <PrimitiveDateRangePickerInput className={joinClasses("${c.dateInput}", className)} {...props} />
  );
}

export function DateRangePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveDateRangePickerTrigger
      aria-label="Open date range picker"
      className={joinClasses("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <CalendarIcon className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveDateRangePickerTrigger>
  );
}

export function DateRangePickerContent({ className, ...props }: PickerContentProps) {
  return (
    <PrimitiveDateRangePickerContent className={joinClasses("${c.datePanel}", className)} {...props} />
  );
}

export const DatePickerRoot = DatePicker.Root;
export const DatePickerPanel = DatePicker.Panel;
export const DateRangePickerRoot = DateRangePicker.Root;
export const DateRangePickerPanel = DateRangePicker.Panel;
export { DatePicker, DateRangePicker };
`,

    "time-picker.tsx": `${clientDirective}${styleImport}import {
  type PickerContentProps,
  type PickerTriggerProps,
  TimePicker,
  TimePickerContent as PrimitiveTimePickerContent,
  TimePickerInput as PrimitiveTimePickerInput,
  TimePickerTrigger as PrimitiveTimePickerTrigger,
  TimeRangePicker,
  TimeRangePickerContent as PrimitiveTimeRangePickerContent,
  TimeRangePickerInput as PrimitiveTimeRangePickerInput,
  TimeRangePickerTrigger as PrimitiveTimeRangePickerTrigger,
} from "@zealakit/chrono-picker-react";
import { Clock } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

${cxHelper()}

export function TimePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveTimePickerInput>) {
  return <PrimitiveTimePickerInput className={joinClasses("${c.dateInput}", className)} {...props} />;
}

export function TimePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveTimePickerTrigger
      aria-label="Open time picker"
      className={joinClasses("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <Clock className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveTimePickerTrigger>
  );
}

export function TimePickerContent({ className, ...props }: PickerContentProps) {
  return <PrimitiveTimePickerContent className={joinClasses("${c.timePanel}", className)} {...props} />;
}

export function TimeRangePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveTimeRangePickerInput>) {
  return (
    <PrimitiveTimeRangePickerInput className={joinClasses("${c.dateInput}", className)} {...props} />
  );
}

export function TimeRangePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveTimeRangePickerTrigger
      aria-label="Open time range picker"
      className={joinClasses("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <Clock className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveTimeRangePickerTrigger>
  );
}

export function TimeRangePickerContent({ className, ...props }: PickerContentProps) {
  return (
    <PrimitiveTimeRangePickerContent className={joinClasses("${c.timePanel}", className)} {...props} />
  );
}

export const TimePickerRoot = TimePicker.Root;
export const TimePickerPanel = TimePicker.Panel;
export const TimeRangePickerRoot = TimeRangePicker.Root;
export const TimeRangePickerPanel = TimeRangePicker.Panel;
export { TimePicker, TimeRangePicker };
`,

    "datetime-picker.tsx": `${clientDirective}${styleImport}import {
  DateTimePicker,
  DateTimePickerContent as PrimitiveDateTimePickerContent,
  DateTimePickerInput as PrimitiveDateTimePickerInput,
  DateTimePickerTrigger as PrimitiveDateTimePickerTrigger,
  DateTimeRangePicker,
  DateTimeRangePickerContent as PrimitiveDateTimeRangePickerContent,
  DateTimeRangePickerInput as PrimitiveDateTimeRangePickerInput,
  DateTimeRangePickerTrigger as PrimitiveDateTimeRangePickerTrigger,
  type PickerContentProps,
  type PickerTriggerProps,
} from "@zealakit/chrono-picker-react";
import { CalendarClock } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

${cxHelper()}

export function DateTimePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDateTimePickerInput>) {
  return (
    <PrimitiveDateTimePickerInput className={joinClasses("${c.dateInput}", className)} {...props} />
  );
}

export function DateTimePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveDateTimePickerTrigger
      aria-label="Open date and time picker"
      className={joinClasses("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <CalendarClock className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveDateTimePickerTrigger>
  );
}

export function DateTimePickerContent({ className, ...props }: PickerContentProps) {
  return (
    <PrimitiveDateTimePickerContent className={joinClasses("${c.datetimePanel}", className)} {...props} />
  );
}

export function DateTimeRangePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDateTimeRangePickerInput>) {
  return (
    <PrimitiveDateTimeRangePickerInput
      className={joinClasses("${c.dateInput}", className)}
      {...props}
    />
  );
}

export function DateTimeRangePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveDateTimeRangePickerTrigger
      aria-label="Open date and time range picker"
      className={joinClasses("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <CalendarClock className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveDateTimeRangePickerTrigger>
  );
}

export function DateTimeRangePickerContent({ className, ...props }: PickerContentProps) {
  return (
    <PrimitiveDateTimeRangePickerContent
      className={joinClasses("${c.datetimePanel}", className)}
      {...props}
    />
  );
}

export const DateTimePickerRoot = DateTimePicker.Root;
export const DateTimePickerPanel = DateTimePicker.Panel;
export const DateTimeRangePickerRoot = DateTimeRangePicker.Root;
export const DateTimeRangePickerPanel = DateTimeRangePicker.Panel;
export { DateTimePicker, DateTimeRangePicker };
`,

    "datagrid.tsx": `${clientDirective}${styleImport}import { createDataGrid, DataGrid as PrimitiveDataGrid } from "@zealakit/datagrid-react";
import type { ComponentPropsWithoutRef } from "react";

${cxHelper()}

export function DataGrid({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDataGrid>) {
  return (
    <div className={joinClasses("${c.dataGrid}", className)}>
      <PrimitiveDataGrid {...props} />
    </div>
  );
}

export { createDataGrid };
`,

    "index.ts": `${clientDirective}export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from "./button";
export {
  Calendar,
  CalendarCell,
  CalendarMonthGrid,
  CalendarNextButton,
  CalendarPrevButton,
  CalendarTitle,
  CalendarTodayButton,
  CalendarViewButton,
  CalendarWeekdayHeader,
  MiniCalendar,
  MiniCalendarCell,
  MiniCalendarGrid,
  MiniCalendarNextButton,
  MiniCalendarPrevButton,
  MiniCalendarTitle,
  MiniCalendarWeekdayHeader,
} from "./calendar";
export {
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerPanel,
  DatePickerRoot,
  DatePickerTrigger,
  DateRangePicker,
  DateRangePickerContent,
  DateRangePickerInput,
  DateRangePickerPanel,
  DateRangePickerRoot,
  DateRangePickerTrigger,
} from "./date-picker";
export {
  DateTimePicker,
  DateTimePickerContent,
  DateTimePickerInput,
  DateTimePickerPanel,
  DateTimePickerRoot,
  DateTimePickerTrigger,
  DateTimeRangePicker,
  DateTimeRangePickerContent,
  DateTimeRangePickerInput,
  DateTimeRangePickerPanel,
  DateTimeRangePickerRoot,
  DateTimeRangePickerTrigger,
} from "./datetime-picker";
export { Checkbox, type CheckboxProps } from "./checkbox";
export { createDataGrid, DataGrid } from "./datagrid";
export {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./disclosure";
export { Input, type InputProps } from "./input";
export {
  NativeSelectField,
  NativeSelectLabel,
  NativeSelectOption,
  NativeSelectOptionGroup,
  type NativeSelectProps,
} from "./native-select";
export {
  Alert,
  AlertClose,
  AlertDescription,
  AlertTitle,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastRoot,
  ToastTitle,
  toast,
  useToasts,
} from "./notice";
export {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./overlay";
export {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
  MaskedInput,
  NumberInput,
} from "./pattern-input";
export {
  RadioGroup,
  RadioGroupItem,
  type RadioGroupItemProps,
  type RadioGroupProps,
} from "./radio-group";
export {
  SelectContent,
  SelectEmpty,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectLabel,
  SelectRoot,
  SelectTrigger,
  SelectValue,
} from "./select";
export {
  TimePicker,
  TimePickerContent,
  TimePickerInput,
  TimePickerPanel,
  TimePickerRoot,
  TimePickerTrigger,
  TimeRangePicker,
  TimeRangePickerContent,
  TimeRangePickerInput,
  TimeRangePickerPanel,
  TimeRangePickerRoot,
  TimeRangePickerTrigger,
} from "./time-picker";
export {
  TreeEmpty,
  TreeItem,
  TreeItemLabel,
  TreeItems,
  TreeItemToggle,
  TreeView,
  useTree,
} from "./treeview";
`,
  };
}
