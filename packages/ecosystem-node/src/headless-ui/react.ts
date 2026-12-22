import { getHeadlessClasses, type HeadlessCssMode, stylesheetFilename } from "./styles.js";

export function renderReactHeadlessFiles(
  mode: HeadlessCssMode,
  useClient: boolean,
  cnImportPath = "@/lib/utils",
): Record<string, string> {
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";

  return {
    "button.tsx":
      mode === "sass"
        ? `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "default" | "secondary" | "outline" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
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
      className={cn("zk-button", \`zk-button--\${variant}\`, \`zk-button--\${size}\`, className)}
      {...props}
    />
  );
}
`
        : `${clientDirective}${styleImport}import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "${cnImportPath}";

export const buttonVariants = cva("${c.buttonBase}", {
  variants: {
    variant: {
      default: "${c.buttonDefault}",
      secondary: "${c.buttonSecondary}",
      outline: "${c.buttonOutline}",
      ghost: "${c.buttonGhost}",
      destructive: "${c.buttonDestructive}",
    },
    size: {
      sm: "${c.buttonSm}",
      md: "${c.buttonMd}",
      lg: "${c.buttonLg}",
      icon: "${c.buttonIcon}",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "md",
  },
});

export type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;
export type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>;

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export function Button({
  type = "button",
  variant,
  size,
  className,
  ...props
}: ButtonProps) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
`,

    "input.tsx":
      mode === "sass"
        ? `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import type { InputHTMLAttributes } from "react";

export type InputSize = "sm" | "md" | "lg";

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  size?: InputSize;
  invalid?: boolean;
};

export function Input({ size = "md", invalid = false, className, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || props["aria-invalid"]}
      className={cn(
        "zk-input",
        \`zk-input--\${size}\`,
        invalid ? "zk-input--invalid" : undefined,
        className,
      )}
      {...props}
    />
  );
}
`
        : `${clientDirective}${styleImport}import { cva, type VariantProps } from "class-variance-authority";
import type { InputHTMLAttributes } from "react";
import { cn } from "${cnImportPath}";

export const inputVariants = cva("${c.input}", {
  variants: {
    size: {
      sm: "${c.inputSm}",
      md: "${c.inputMd}",
      lg: "${c.inputLg}",
    },
    invalid: {
      true: "${c.inputInvalid}",
      false: "",
    },
  },
  defaultVariants: {
    size: "md",
    invalid: false,
  },
});

export type InputSize = NonNullable<VariantProps<typeof inputVariants>["size"]>;

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> &
  VariantProps<typeof inputVariants>;

export function Input({ size, invalid, className, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || props["aria-invalid"]}
      className={cn(inputVariants({ size, invalid }), className)}
      {...props}
    />
  );
}
`,

    "checkbox.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import type { InputHTMLAttributes, ReactNode } from "react";

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: ReactNode;
};

export function Checkbox({ label, className, ...props }: CheckboxProps) {
  return (
    <label className={cn("${c.checkboxLabel}", className)}>
      <input type="checkbox" className="${c.checkboxInput}" {...props} />
      {label ? <span>{label}</span> : null}
    </label>
  );
}
`,

    "radio-group.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  createContext,
  useContext,
  useId,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

type RadioGroupContextValue = {
  name: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export type RadioGroupProps = HTMLAttributes<HTMLDivElement> & {
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

export type RadioGroupItemProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: ReactNode;
};

export function RadioGroup({
  name,
  value,
  defaultValue,
  onValueChange,
  className,
  children,
  ...props
}: RadioGroupProps) {
  const generatedName = useId();
  const groupName = name ?? generatedName;
  return (
    <RadioGroupContext.Provider value={{ name: groupName, value, defaultValue, onValueChange }}>
      <div role="radiogroup" className={cn("${c.radioGroup}", className)} {...props}>
        {children}
      </div>
    </RadioGroupContext.Provider>
  );
}

export function RadioGroupItem({
  label,
  className,
  name,
  value,
  checked,
  defaultChecked,
  onChange,
  ...props
}: RadioGroupItemProps) {
  const group = useContext(RadioGroupContext);
  const resolvedName = name ?? group?.name;
  const resolvedChecked =
    checked !== undefined
      ? checked
      : group?.value !== undefined
        ? group.value === String(value ?? "")
        : undefined;
  const resolvedDefaultChecked =
    resolvedChecked === undefined && defaultChecked === undefined && group?.defaultValue !== undefined
      ? group.defaultValue === String(value ?? "")
      : defaultChecked;
  return (
    <label className={cn("${c.radioItem}", className)}>
      <input
        type="radio"
        name={resolvedName}
        value={value}
        checked={resolvedChecked}
        defaultChecked={resolvedDefaultChecked}
        onChange={(event) => {
          onChange?.(event);
          if (event.target.checked && group?.onValueChange) {
            group.onValueChange(event.target.value);
          }
        }}
        className="${c.radioInput}"
        {...props}
      />
      {label ? <span>{label}</span> : null}
    </label>
  );
}
`,

    "overlay.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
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

export function DialogBackdrop({ className, ...props }: DialogBackdropProps) {
  return <PrimitiveDialogBackdrop className={cn("${c.backdrop}", className)} {...props} />;
}

export function DialogContent({ className, children, ...props }: DialogContentProps) {
  return (
    <DialogPortal>
      <DialogBackdrop />
      <PrimitiveDialogContent className={cn("${c.dialogContent}", className)} {...props}>
        {children}
        <DialogClose aria-label="Close" className="${c.dialogClose}">
          <X className="${c.iconSm}" aria-hidden="true" />
        </DialogClose>
      </PrimitiveDialogContent>
    </DialogPortal>
  );
}

export function DialogHeader({ className, ...props }: DialogHeaderProps) {
  return <PrimitiveDialogHeader className={cn("${c.dialogHeader}", className)} {...props} />;
}

export function DialogTitle({ className, ...props }: DialogTitleProps) {
  return <PrimitiveDialogTitle className={cn("${c.dialogTitle}", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: DialogDescriptionProps) {
  return (
    <PrimitiveDialogDescription
      className={cn("${c.dialogDescription}", className)}
      {...props}
    />
  );
}

export function DialogFooter({ className, ...props }: DialogFooterProps) {
  return <PrimitiveDialogFooter className={cn("${c.dialogFooter}", className)} {...props} />;
}

export function PopoverContent({ className, ...props }: PopoverContentProps) {
  return <PrimitivePopoverContent className={cn("${c.popoverContent}", className)} {...props} />;
}

export function TooltipContent({ className, ...props }: TooltipContentProps) {
  return <PrimitiveTooltipContent className={cn("${c.tooltipContent}", className)} {...props} />;
}

export function ContextMenuContent({ className, ...props }: ContextMenuContentProps) {
  return <PrimitiveContextMenuContent className={cn("${c.menuContent}", className)} {...props} />;
}

export function ContextMenuItem({ className, ...props }: ContextMenuItemProps) {
  return <PrimitiveContextMenuItem className={cn("${c.menuItem}", className)} {...props} />;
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

    "notice.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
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

// Alert and Toast stay decoupled from @zealakit/overlay.
export function Alert({ className, children, ...props }: AlertRootProps) {
  return (
    <PrimitiveAlertRoot className={cn("${c.alert}", className)} {...props}>
      <Info className="${c.iconSm}" aria-hidden="true" />
      <div>{children}</div>
    </PrimitiveAlertRoot>
  );
}

export function AlertTitle({ className, ...props }: AlertTitleProps) {
  return <PrimitiveAlertTitle className={cn("${c.alertTitle}", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: AlertDescriptionProps) {
  return (
    <PrimitiveAlertDescription
      className={cn("${c.alertDescription}", className)}
      {...props}
    />
  );
}

export function AlertClose({ className, children, ...props }: AlertCloseProps) {
  return (
    <PrimitiveAlertClose
      aria-label="Dismiss alert"
      className={cn("${c.alertClose}", className)}
      {...props}
    >
      {children ?? <X className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveAlertClose>
  );
}

export function ToastRegion({ className, ...props }: ToastRegionProps) {
  return <PrimitiveToastRegion className={cn("${c.toastRegion}", className)} {...props} />;
}

export function ToastRoot({ className, ...props }: ToastRootProps) {
  return <PrimitiveToastRoot className={cn("${c.toastRoot}", className)} {...props} />;
}

export function ToastTitle({ className, ...props }: ToastTitleProps) {
  return <PrimitiveToastTitle className={cn("${c.toastTitle}", className)} {...props} />;
}

export function ToastDescription({ className, ...props }: ToastDescriptionProps) {
  return (
    <PrimitiveToastDescription
      className={cn("${c.toastDescription}", className)}
      {...props}
    />
  );
}

export function ToastClose({ className, children, ...props }: ToastCloseProps) {
  return (
    <PrimitiveToastClose
      aria-label="Dismiss notification"
      className={cn("${c.toastClose}", className)}
      {...props}
    >
      {children ?? <X className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveToastClose>
  );
}

export { toast, useToasts };
`,

    "native-select.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import { NativeSelect, type NativeSelectRootProps } from "@zealakit/omniselect-react/native";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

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
    <div className={cn("${c.nativeSelectRoot}", className)}>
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

    "select.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import { Select, type SelectRootProps } from "@zealakit/omniselect-react/select";
import { Check, ChevronDown } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

export function SelectRoot<T = unknown>(props: SelectRootProps<T>) {
  return <Select.Root {...props} />;
}

export function SelectTrigger({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof Select.Trigger>) {
  return (
    <Select.Trigger className={cn("${c.selectTrigger}", className)} {...props}>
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
    <Select.Popover className={cn("${c.selectPopover}", className)} {...props}>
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
    <Select.Item className={cn("${c.selectItem}", className)} {...props}>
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
  return <Select.Empty className={cn("${c.selectEmpty}", className)} {...props} />;
}

export const SelectValue = Select.Value;
export const SelectLabel = Select.Label;
export const SelectGroup = Select.Group;
export const SelectGroupLabel = Select.GroupLabel;
`,

    "disclosure.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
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

export function Accordion({ className, ...props }: AccordionProps) {
  return <PrimitiveAccordion className={cn("${c.accordion}", className)} {...props} />;
}

export function AccordionItem({ className, ...props }: AccordionItemProps) {
  return <PrimitiveAccordionItem className={cn("${c.accordionItem}", className)} {...props} />;
}

export function AccordionTrigger({ className, children, ...props }: AccordionTriggerProps) {
  return (
    <PrimitiveAccordionTrigger
      className={cn("${c.accordionTrigger}", className)}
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
      className={cn("${c.accordionContent}", className)}
      {...props}
    />
  );
}

export function CollapsibleTrigger({ className, children, ...props }: CollapsibleTriggerProps) {
  return (
    <PrimitiveCollapsibleTrigger
      className={cn("${c.collapsibleTrigger}", className)}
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
      className={cn("${c.collapsibleContent}", className)}
      {...props}
    />
  );
}

export { Collapsible };
`,

    "treeview.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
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
import type { ComponentPropsWithoutRef } from "react";

export function TreeView<T = unknown>({ className, ...props }: TreeProps<T>) {
  return <PrimitiveTree className={cn("${c.tree}", className)} {...props} />;
}

export function TreeItem<T = unknown>({
  className,
  children,
  ...props
}: TreeItemProps<T> & { className?: string }) {
  return (
    <PrimitiveTreeItem asChild {...props}>
      <div className={cn("${c.treeItem}", className)}>{children}</div>
    </PrimitiveTreeItem>
  );
}

export function TreeItemToggle({
  asChild: _asChild,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveTreeItemToggle> & { className?: string }) {
  return (
    <PrimitiveTreeItemToggle {...props} asChild>
      <button type="button" aria-label="Toggle item" className={cn("${c.treeToggle}", className)}>
        {children ?? <ChevronRight className="${c.iconChevron}" aria-hidden="true" />}
      </button>
    </PrimitiveTreeItemToggle>
  );
}

export function TreeItemLabel({
  asChild: _asChild,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveTreeItemLabel> & { className?: string }) {
  return (
    <PrimitiveTreeItemLabel {...props} asChild>
      <span className={cn("${c.treeLabel}", className)}>{children}</span>
    </PrimitiveTreeItemLabel>
  );
}

export function TreeEmpty({
  asChild: _asChild,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveTreeEmpty> & { className?: string }) {
  return (
    <PrimitiveTreeEmpty {...props} asChild>
      <div className={cn("${c.treeEmpty}", className)}>{children}</div>
    </PrimitiveTreeEmpty>
  );
}

export { TreeItems, useTree };
`,

    "pattern-input.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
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

export function MaskedInput({ className, ...props }: MaskedInputComponentProps) {
  return <PrimitiveMaskedInput className={cn("${c.input}", className)} {...props} />;
}

export function NumberInput({ className, ...props }: NumberInputComponentProps) {
  return <PrimitiveNumberInput className={cn("${c.input}", className)} {...props} />;
}

export function InputOTPGroup({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveInputOTPGroup>) {
  return <PrimitiveInputOTPGroup className={cn("${c.otpGroup}", className)} {...props} />;
}

export function InputOTPSlot({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveInputOTPSlot>) {
  return <PrimitiveInputOTPSlot className={cn("${c.otpSlot}", className)} {...props} />;
}

export { InputOTP, InputOTPSeparator };
`,

    "calendar.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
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

export function Calendar({ className, ...props }: ComponentPropsWithoutRef<typeof PrimitiveCalendar>) {
  return <PrimitiveCalendar className={cn("${c.calendar}", className)} {...props} />;
}

export function CalendarTitle({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveCalendarTitle>) {
  return (
    <PrimitiveCalendarTitle className={cn("${c.calendarTitle}", className)} {...props} />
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
      className={cn("${c.dateNavButton}", className)}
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
      className={cn("${c.dateNavButton}", className)}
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
    <PrimitiveCalendarMonthGrid className={cn("${c.calendarGrid}", className)} {...props} />
  );
}

export function CalendarCell({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveCalendarCell>) {
  return (
    <PrimitiveCalendarCell className={cn("${c.calendarCell}", className)} {...props} />
  );
}

export function MiniCalendar({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveMiniCalendar>) {
  return <PrimitiveMiniCalendar className={cn("${c.datePanel}", className)} {...props} />;
}

export function MiniCalendarPrevButton({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveMiniCalendarPrevButton>) {
  return (
    <PrimitiveMiniCalendarPrevButton
      aria-label="Previous month"
      className={cn("${c.dateNavButton}", className)}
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
      className={cn("${c.dateNavButton}", className)}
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

    "date-picker.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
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

export function DatePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDatePickerInput>) {
  return <PrimitiveDatePickerInput className={cn("${c.dateInput}", className)} {...props} />;
}

export function DatePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveDatePickerTrigger
      aria-label="Open date picker"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <CalendarIcon className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveDatePickerTrigger>
  );
}

export function DatePickerContent({ className, ...props }: PickerContentProps) {
  return <PrimitiveDatePickerContent className={cn("${c.datePanel}", className)} {...props} />;
}

export function DateRangePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDateRangePickerInput>) {
  return (
    <PrimitiveDateRangePickerInput className={cn("${c.dateInput}", className)} {...props} />
  );
}

export function DateRangePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveDateRangePickerTrigger
      aria-label="Open date range picker"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <CalendarIcon className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveDateRangePickerTrigger>
  );
}

export function DateRangePickerContent({ className, ...props }: PickerContentProps) {
  return (
    <PrimitiveDateRangePickerContent className={cn("${c.datePanel}", className)} {...props} />
  );
}

export const DatePickerRoot = DatePicker.Root;
export const DatePickerPanel = DatePicker.Panel;
export const DateRangePickerRoot = DateRangePicker.Root;
export const DateRangePickerPanel = DateRangePicker.Panel;
export { DatePicker, DateRangePicker };
`,

    "time-picker.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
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

export function TimePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveTimePickerInput>) {
  return <PrimitiveTimePickerInput className={cn("${c.dateInput}", className)} {...props} />;
}

export function TimePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveTimePickerTrigger
      aria-label="Open time picker"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <Clock className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveTimePickerTrigger>
  );
}

export function TimePickerContent({ className, ...props }: PickerContentProps) {
  return <PrimitiveTimePickerContent className={cn("${c.timePanel}", className)} {...props} />;
}

export function TimeRangePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveTimeRangePickerInput>) {
  return (
    <PrimitiveTimeRangePickerInput className={cn("${c.dateInput}", className)} {...props} />
  );
}

export function TimeRangePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveTimeRangePickerTrigger
      aria-label="Open time range picker"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <Clock className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveTimeRangePickerTrigger>
  );
}

export function TimeRangePickerContent({ className, ...props }: PickerContentProps) {
  return (
    <PrimitiveTimeRangePickerContent className={cn("${c.timePanel}", className)} {...props} />
  );
}

export const TimePickerRoot = TimePicker.Root;
export const TimePickerPanel = TimePicker.Panel;
export const TimeRangePickerRoot = TimeRangePicker.Root;
export const TimeRangePickerPanel = TimeRangePicker.Panel;
export { TimePicker, TimeRangePicker };
`,

    "datetime-picker.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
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

export function DateTimePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDateTimePickerInput>) {
  return (
    <PrimitiveDateTimePickerInput className={cn("${c.dateInput}", className)} {...props} />
  );
}

export function DateTimePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveDateTimePickerTrigger
      aria-label="Open date and time picker"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <CalendarClock className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveDateTimePickerTrigger>
  );
}

export function DateTimePickerContent({ className, ...props }: PickerContentProps) {
  return (
    <PrimitiveDateTimePickerContent className={cn("${c.datetimePanel}", className)} {...props} />
  );
}

export function DateTimeRangePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDateTimeRangePickerInput>) {
  return (
    <PrimitiveDateTimeRangePickerInput
      className={cn("${c.dateInput}", className)}
      {...props}
    />
  );
}

export function DateTimeRangePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveDateTimeRangePickerTrigger
      aria-label="Open date and time range picker"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <CalendarClock className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveDateTimeRangePickerTrigger>
  );
}

export function DateTimeRangePickerContent({ className, ...props }: PickerContentProps) {
  return (
    <PrimitiveDateTimeRangePickerContent
      className={cn("${c.datetimePanel}", className)}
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

    "datagrid.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import { createDataGrid, DataGrid as PrimitiveDataGrid } from "@zealakit/datagrid-react";
import type { ComponentPropsWithoutRef } from "react";

export function DataGrid({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDataGrid>) {
  return (
    <div className={cn("${c.dataGrid}", className)}>
      <PrimitiveDataGrid {...props} />
    </div>
  );
}

export { createDataGrid };
`,

    "switch.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  Switch as PrimitiveSwitch,
  type SwitchProps,
  SwitchThumb as PrimitiveSwitchThumb,
  type SwitchThumbProps,
  useSwitch,
} from "@zealakit/toggle-react";

export function Switch({ className, children, ...props }: SwitchProps) {
  return (
    <PrimitiveSwitch className={cn("${c.switchRoot}", className)} {...props}>
      {children ?? <SwitchThumb />}
    </PrimitiveSwitch>
  );
}

export function SwitchThumb({ className, ...props }: SwitchThumbProps) {
  return <PrimitiveSwitchThumb className={cn("${c.switchThumb}", className)} {...props} />;
}

export { useSwitch };
`,

    "toggle-button.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  ToggleButton as PrimitiveToggleButton,
  type ToggleButtonProps,
  ToggleGroup as PrimitiveToggleGroup,
  ToggleGroupItem as PrimitiveToggleGroupItem,
  type ToggleGroupItemProps,
  type ToggleGroupProps,
  useToggleButton,
  useToggleGroup,
} from "@zealakit/toggle-react";

export function ToggleButton({ className, ...props }: ToggleButtonProps) {
  return <PrimitiveToggleButton className={cn("${c.toggleButton}", className)} {...props} />;
}

export function ToggleGroup(props: ToggleGroupProps) {
  return <PrimitiveToggleGroup {...props} className={cn("${c.toggleGroup}", props.className)} />;
}

export function ToggleGroupItem({ className, ...props }: ToggleGroupItemProps) {
  return <PrimitiveToggleGroupItem className={cn("${c.toggleButton}", className)} {...props} />;
}

export { useToggleButton, useToggleGroup };
`,

    "progress-bar.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  ProgressBar as PrimitiveProgressBar,
  ProgressBarIndicator as PrimitiveProgressBarIndicator,
  type ProgressBarIndicatorProps,
  ProgressBarLabel,
  type ProgressBarProps,
  ProgressBarTrack as PrimitiveProgressBarTrack,
  type ProgressBarTrackProps,
  ProgressBarValueText,
  useProgressBar,
} from "@zealakit/progress-react";

export function ProgressBar({ className, ...props }: ProgressBarProps) {
  return <PrimitiveProgressBar className={cn("${c.progressBar}", className)} {...props} />;
}

export function ProgressBarTrack({ className, ...props }: ProgressBarTrackProps) {
  return <PrimitiveProgressBarTrack className={cn("${c.progressBarTrack}", className)} {...props} />;
}

export function ProgressBarIndicator({ className, ...props }: ProgressBarIndicatorProps) {
  return (
    <PrimitiveProgressBarIndicator
      className={cn("${c.progressBarIndicator}", className)}
      {...props}
    />
  );
}

export { ProgressBarLabel, ProgressBarValueText, useProgressBar };
`,

    "progress-circle.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  ProgressCircle as PrimitiveProgressCircle,
  ProgressCircleIndicator as PrimitiveProgressCircleIndicator,
  type ProgressCircleIndicatorProps,
  ProgressCircleLabel as PrimitiveProgressCircleLabel,
  type ProgressCircleLabelProps,
  type ProgressCircleProps,
  ProgressCircleRing,
  ProgressCircleTrack as PrimitiveProgressCircleTrack,
  type ProgressCircleTrackProps,
  ProgressCircleValueText,
  useProgressCircle,
} from "@zealakit/progress-react";

export function ProgressCircle({ className, ...props }: ProgressCircleProps) {
  return <PrimitiveProgressCircle className={cn("${c.progressCircle}", className)} {...props} />;
}

export function ProgressCircleTrack({ className, ...props }: ProgressCircleTrackProps) {
  return (
    <PrimitiveProgressCircleTrack className={cn("${c.progressCircleTrack}", className)} {...props} />
  );
}

export function ProgressCircleIndicator({ className, ...props }: ProgressCircleIndicatorProps) {
  return (
    <PrimitiveProgressCircleIndicator
      className={cn("${c.progressCircleIndicator}", className)}
      {...props}
    />
  );
}

export function ProgressCircleLabel({ className, ...props }: ProgressCircleLabelProps) {
  return (
    <PrimitiveProgressCircleLabel className={cn("${c.progressCircleLabel}", className)} {...props} />
  );
}

export { ProgressCircleRing, ProgressCircleValueText, useProgressCircle };
`,

    "stepper.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  Stepper as PrimitiveStepper,
  StepperContent as PrimitiveStepperContent,
  type StepperContentProps,
  StepperDescription,
  StepperIndicator as PrimitiveStepperIndicator,
  type StepperIndicatorProps,
  StepperList as PrimitiveStepperList,
  type StepperListProps,
  StepperNextTrigger,
  StepperPrevTrigger,
  type StepperProps,
  StepperResetTrigger,
  StepperSeparator,
  StepperStep as PrimitiveStepperStep,
  type StepperStepProps,
  StepperTitle as PrimitiveStepperTitle,
  type StepperTitleProps,
  StepperTrigger as PrimitiveStepperTrigger,
  type StepperTriggerProps,
  useStepper,
} from "@zealakit/progress-react";

export function Stepper({ className, ...props }: StepperProps) {
  return <PrimitiveStepper className={cn("${c.stepper}", className)} {...props} />;
}

export function StepperList({ className, ...props }: StepperListProps) {
  return <PrimitiveStepperList className={cn("${c.stepperList}", className)} {...props} />;
}

export function StepperStep({ className, ...props }: StepperStepProps) {
  return <PrimitiveStepperStep className={cn("${c.stepperStep}", className)} {...props} />;
}

export function StepperTrigger({ className, ...props }: StepperTriggerProps) {
  return <PrimitiveStepperTrigger className={cn("${c.stepperTrigger}", className)} {...props} />;
}

export function StepperIndicator({ className, ...props }: StepperIndicatorProps) {
  return <PrimitiveStepperIndicator className={cn("${c.stepperIndicator}", className)} {...props} />;
}

export function StepperTitle({ className, ...props }: StepperTitleProps) {
  return <PrimitiveStepperTitle className={cn("${c.stepperTitle}", className)} {...props} />;
}

export function StepperContent({ className, ...props }: StepperContentProps) {
  return <PrimitiveStepperContent className={cn("${c.stepperContent}", className)} {...props} />;
}

export {
  StepperDescription,
  StepperNextTrigger,
  StepperPrevTrigger,
  StepperResetTrigger,
  StepperSeparator,
  useStepper,
};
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
export { Switch, SwitchThumb, useSwitch } from "./switch";
export {
  ToggleButton,
  ToggleGroup,
  ToggleGroupItem,
  useToggleButton,
  useToggleGroup,
} from "./toggle-button";
export {
  ProgressBar,
  ProgressBarIndicator,
  ProgressBarLabel,
  ProgressBarTrack,
  ProgressBarValueText,
  useProgressBar,
} from "./progress-bar";
export {
  ProgressCircle,
  ProgressCircleIndicator,
  ProgressCircleLabel,
  ProgressCircleRing,
  ProgressCircleTrack,
  ProgressCircleValueText,
  useProgressCircle,
} from "./progress-circle";
export {
  Stepper,
  StepperContent,
  StepperDescription,
  StepperIndicator,
  StepperList,
  StepperNextTrigger,
  StepperPrevTrigger,
  StepperResetTrigger,
  StepperSeparator,
  StepperStep,
  StepperTitle,
  StepperTrigger,
  useStepper,
} from "./stepper";
`,
  };
}
