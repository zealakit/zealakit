import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderReactBaseExtraFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";

  return {
    "textarea.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import type { TextareaHTMLAttributes } from "react";

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  invalid?: boolean;
};

export function Textarea({ invalid = false, className, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={invalid || props["aria-invalid"] || undefined}
      className={cn("${c.textarea}", className)}
      {...props}
    />
  );
}
`,
    "badge.tsx": `${clientDirective}${styleImport}import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "${cnImportPath}";

export const badgeVariants = cva("${c.badgeBase}", {
  variants: {
    variant: {
      default: "${c.badgeDefault}",
      secondary: "${c.badgeSecondary}",
      destructive: "${c.badgeDestructive}",
      outline: "${c.badgeOutline}",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>;

export function Badge({ variant, className, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
`,
    "card.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import type { HTMLAttributes } from "react";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("${c.card}", className)} {...props} />;
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("${c.cardHeader}", className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("${c.cardTitle}", className)} {...props} />;
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("${c.cardDescription}", className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("${c.cardContent}", className)} {...props} />;
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("${c.cardFooter}", className)} {...props} />;
}
`,
    "field-error.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import type { HTMLAttributes } from "react";

export type FieldErrorProps = HTMLAttributes<HTMLParagraphElement> & {
  message?: string | null;
};

export function FieldError({ message, children, className, ...props }: FieldErrorProps) {
  const content = message ?? children;
  if (!content) return null;
  return (
    <p role="alert" className={cn("${c.fieldError}", className)} {...props}>
      {content}
    </p>
  );
}
`,
  };
}

export function renderReactOverlayExtraFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";

  return {
    "dialog.tsx": `${clientDirective}export {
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
} from "./overlay";
`,
    "sheet.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent as PrimitiveDialogContent,
  type DialogContentProps,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@zealakit/overlay-react";
import { X } from "lucide-react";

export type SheetSide = "left" | "right" | "top" | "bottom";
export type SheetSize = "sm" | "md" | "lg";

export type SheetContentProps = DialogContentProps & {
  side?: SheetSide;
  size?: SheetSize;
};

const SIDE_CLASSES: Record<SheetSide, string> = {
  right: "${c.sheetRight}",
  left: "${c.sheetLeft}",
  top: "${c.sheetTop}",
  bottom: "${c.sheetBottom}",
};

const SIZE_CLASSES: Record<SheetSize, string> = {
  sm: "${c.sheetSm}",
  md: "${c.sheetMd}",
  lg: "${c.sheetLg}",
};

export function SheetContent({
  side = "right",
  size = "md",
  className,
  children,
  ...props
}: SheetContentProps) {
  const isHorizontal = side === "left" || side === "right";
  return (
    <DialogPortal>
      <DialogBackdrop className="${c.backdrop}" />
      <PrimitiveDialogContent
        className={cn(
          "${c.sheetBase}",
          SIDE_CLASSES[side],
          isHorizontal ? SIZE_CLASSES[size] : "",
          className,
        )}
        {...props}
      >
        {children}
        <DialogClose aria-label="Close" className="${c.dialogClose}">
          <X className="${c.iconSm}" aria-hidden="true" />
        </DialogClose>
      </PrimitiveDialogContent>
    </DialogPortal>
  );
}

export {
  Dialog as Sheet,
  DialogClose as SheetClose,
  DialogDescription as SheetDescription,
  DialogFooter as SheetFooter,
  DialogHeader as SheetHeader,
  DialogPortal as SheetPortal,
  DialogTitle as SheetTitle,
  DialogTrigger as SheetTrigger,
};
`,
  };
}

export function renderReactNoticeExtraFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const clientDirective = ctx.useClient ? '"use client";\n\n' : "";
  return {
    "toast.tsx": `${clientDirective}export {
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastRoot,
  ToastTitle,
  toast,
  useToasts,
} from "./notice";
`,
  };
}
