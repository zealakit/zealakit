import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderReactNoticeFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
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
  };
}
