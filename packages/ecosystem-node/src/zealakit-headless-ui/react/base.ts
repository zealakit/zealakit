import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderReactBaseFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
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
  };
}
