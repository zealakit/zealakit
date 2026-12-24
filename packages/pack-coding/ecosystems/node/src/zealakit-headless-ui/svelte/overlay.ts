import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderSvelteOverlayFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "overlay-dialog.svelte": `<script lang="ts">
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

  type Props = {
    title?: string;
    description?: string;
    trigger?: Snippet;
    children?: Snippet;
  };

  let { title, description, trigger, children }: Props = $props();
</script>

<Dialog>
  {#if trigger}
    <DialogTrigger>{@render trigger()}</DialogTrigger>
  {/if}
  <DialogBackdrop class="${c.backdrop}" />
  <DialogContent class="${c.dialogContent}">
    {#if title || description}
      <DialogHeader class="${c.dialogHeader}">
        {#if title}
          <DialogTitle class="${c.dialogTitle}">{title}</DialogTitle>
        {/if}
        {#if description}
          <DialogDescription class="${c.dialogDescription}">{description}</DialogDescription>
        {/if}
      </DialogHeader>
    {/if}
    {#if children}
      {@render children()}
    {/if}
    <DialogClose aria-label="Close" class="${c.dialogClose}">
      <X class="${c.iconSm}" aria-hidden="true" />
    </DialogClose>
  </DialogContent>
</Dialog>
`,
  };
}
