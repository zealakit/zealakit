import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderVueOverlayFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "overlay-dialog.vue": `<script setup lang="ts">
${styleImport}import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@zealakit/overlay-vue";
import { X } from "lucide-vue-next";

defineProps<{
  title?: string;
  description?: string;
}>();
</script>

<template>
  <Dialog>
    <DialogTrigger v-if="$slots.trigger">
      <slot name="trigger" />
    </DialogTrigger>
    <DialogPortal>
      <DialogBackdrop class="${c.backdrop}" />
      <DialogContent class="${c.dialogContent}">
        <DialogHeader v-if="title || description" class="${c.dialogHeader}">
          <DialogTitle v-if="title" class="${c.dialogTitle}">{{ title }}</DialogTitle>
          <DialogDescription v-if="description" class="${c.dialogDescription}">
            {{ description }}
          </DialogDescription>
        </DialogHeader>
        <slot />
        <DialogClose aria-label="Close" class="${c.dialogClose}">
          <X class="${c.iconSm}" aria-hidden="true" />
        </DialogClose>
      </DialogContent>
    </DialogPortal>
  </Dialog>
</template>
`,
  };
}
