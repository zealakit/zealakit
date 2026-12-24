import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderReactInputsFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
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
  };
}
