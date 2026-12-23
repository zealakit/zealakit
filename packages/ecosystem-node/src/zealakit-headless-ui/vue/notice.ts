import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderVueNoticeFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "notice-alert.vue": `<script setup lang="ts">
${styleImport}import { AlertClose, AlertDescription, AlertRoot, AlertTitle } from "@zealakit/notice-vue";
import { Info, X } from "lucide-vue-next";

defineProps<{
  title?: string;
  dismissible?: boolean;
}>();
</script>

<template>
  <!-- Alert stays decoupled from @zealakit/overlay -->
  <AlertRoot class="${c.alert}">
    <Info class="${c.iconSm}" aria-hidden="true" />
    <div>
      <AlertTitle v-if="title" class="${c.alertTitle}">{{ title }}</AlertTitle>
      <AlertDescription class="${c.alertDescription}">
        <slot />
      </AlertDescription>
    </div>
    <AlertClose v-if="dismissible" aria-label="Dismiss alert" class="${c.alertClose}">
      <X class="${c.iconSm}" aria-hidden="true" />
    </AlertClose>
  </AlertRoot>
</template>
`,

    "notice-toaster.vue": `<script setup lang="ts">
${styleImport}import { ToastRegion } from "@zealakit/notice-vue";
</script>

<template>
  <ToastRegion class="${c.toastRegion}" />
</template>
`,
  };
}
