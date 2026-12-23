import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderReactOverlayFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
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
  };
}
