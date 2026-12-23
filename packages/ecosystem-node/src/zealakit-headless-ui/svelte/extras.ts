import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderSvelteBaseExtraFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const styleImport = sheet ? `  import "./${sheet}";\n` : "";

  return {
    "textarea.svelte": `<script lang="ts">
${styleImport}  import type { HTMLTextareaAttributes } from "svelte/elements";
  import { cn } from "${cnImportPath}";

  type Props = HTMLTextareaAttributes & {
    value?: string;
    invalid?: boolean;
  };

  let { value = $bindable(""), invalid = false, class: className, ...rest }: Props = $props();
</script>

<textarea
  bind:value
  aria-invalid={invalid || rest["aria-invalid"] || undefined}
  class={cn("${c.textarea}", className)}
  {...rest}
></textarea>
`,
    "badge.svelte": `<script lang="ts">
${styleImport}  import { cva, type VariantProps } from "class-variance-authority";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cn } from "${cnImportPath}";

  const badgeVariants = cva("${c.badgeBase}", {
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

  type Props = HTMLAttributes<HTMLSpanElement> &
    VariantProps<typeof badgeVariants> & {
      children?: Snippet;
    };

  let { variant = "default", class: className, children, ...rest }: Props = $props();
</script>

<span class={cn(badgeVariants({ variant }), className)} {...rest}>
  {#if children}
    {@render children()}
  {/if}
</span>
`,
    "card.svelte": `<script lang="ts">
${styleImport}  import type { Snippet } from "svelte";
  import { cn } from "${cnImportPath}";

  type Props = {
    title?: string;
    description?: string;
    class?: string;
    header?: Snippet;
    children?: Snippet;
    footer?: Snippet;
  };

  let { title, description, class: className, header, children, footer }: Props = $props();
</script>

<div class={cn("${c.card}", className)}>
  {#if header || title || description}
    <div class="${c.cardHeader}">
      {#if header}
        {@render header()}
      {:else}
        {#if title}<h3 class="${c.cardTitle}">{title}</h3>{/if}
        {#if description}<p class="${c.cardDescription}">{description}</p>{/if}
      {/if}
    </div>
  {/if}
  <div class="${c.cardContent}">
    {#if children}{@render children()}{/if}
  </div>
  {#if footer}
    <div class="${c.cardFooter}">{@render footer()}</div>
  {/if}
</div>
`,
    "field-error.svelte": `<script lang="ts">
${styleImport}  import type { Snippet } from "svelte";
  import { cn } from "${cnImportPath}";

  type Props = {
    message?: string | null;
    class?: string;
    children?: Snippet;
  };

  let { message, class: className, children }: Props = $props();
</script>

{#if message || children}
  <p role="alert" class={cn("${c.fieldError}", className)}>
    {#if children}{@render children()}{:else}{message}{/if}
  </p>
{/if}
`,
  };
}

export function renderSvelteOverlayExtraFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const styleImport = sheet ? `  import "./${sheet}";\n` : "";

  return {
    "dialog.svelte": `<script lang="ts">
  import type { Snippet } from "svelte";
  import OverlayDialog from "./overlay-dialog.svelte";

  type Props = {
    title?: string;
    description?: string;
    trigger?: Snippet;
    children?: Snippet;
  };

  let { title, description, trigger, children }: Props = $props();
</script>

<OverlayDialog {title} {description} {trigger} {children} />
`,
    "sheet.svelte": `<script lang="ts">
${styleImport}  import {
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
  } from "@zealakit/overlay-svelte";
  import { X } from "lucide-svelte";
  import type { Snippet } from "svelte";
  import { cn } from "${cnImportPath}";

  export type SheetSide = "left" | "right" | "top" | "bottom";
  export type SheetSize = "sm" | "md" | "lg";

  type Props = {
    title?: string;
    description?: string;
    side?: SheetSide;
    size?: SheetSize;
    class?: string;
    trigger?: Snippet;
    children?: Snippet;
  };

  let {
    title,
    description,
    side = "right",
    size = "md",
    class: className,
    trigger,
    children,
  }: Props = $props();

  const sideClasses: Record<SheetSide, string> = {
    right: "${c.sheetRight}",
    left: "${c.sheetLeft}",
    top: "${c.sheetTop}",
    bottom: "${c.sheetBottom}",
  };
  const sizeClasses: Record<SheetSize, string> = {
    sm: "${c.sheetSm}",
    md: "${c.sheetMd}",
    lg: "${c.sheetLg}",
  };
</script>

<Dialog>
  {#if trigger}
    <DialogTrigger>{@render trigger()}</DialogTrigger>
  {/if}
  <DialogBackdrop class="${c.backdrop}" />
  <DialogContent
    class={cn(
      "${c.sheetBase}",
      sideClasses[side],
      side === "left" || side === "right" ? sizeClasses[size] : "",
      className,
    )}
  >
    {#if title || description}
      <DialogHeader class="${c.dialogHeader}">
        {#if title}<DialogTitle class="${c.dialogTitle}">{title}</DialogTitle>{/if}
        {#if description}<DialogDescription class="${c.dialogDescription}">{description}</DialogDescription>{/if}
      </DialogHeader>
    {/if}
    {#if children}{@render children()}{/if}
    <DialogClose aria-label="Close" class="${c.dialogClose}">
      <X class="${c.iconSm}" aria-hidden="true" />
    </DialogClose>
  </DialogContent>
</Dialog>
`,
  };
}

export function renderSvelteNoticeExtraFiles(): Record<string, string> {
  return {
    "toast.svelte": `<script lang="ts">
  import NoticeToaster from "./notice-toaster.svelte";
</script>

<NoticeToaster />
`,
  };
}
