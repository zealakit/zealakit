import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderVueDisplayFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "disclosure-accordion.vue": `<script setup lang="ts">
${styleImport}import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@zealakit/disclosure-vue";
import { ChevronDown } from "lucide-vue-next";

export type AccordionEntry = {
  value: string;
  title: string;
  content: string;
};

defineProps<{
  items: AccordionEntry[];
}>();
</script>

<template>
  <Accordion class="${c.accordion}">
    <AccordionItem
      v-for="item in items"
      :key="item.value"
      :value="item.value"
      class="${c.accordionItem}"
    >
      <AccordionTrigger class="${c.accordionTrigger}">
        <span>{{ item.title }}</span>
        <ChevronDown class="${c.iconChevron}" aria-hidden="true" />
      </AccordionTrigger>
      <AccordionContent class="${c.accordionContent}">
        {{ item.content }}
      </AccordionContent>
    </AccordionItem>
  </Accordion>
</template>
`,

    "treeview.vue": `<script setup lang="ts">
${styleImport}import { Tree, TreeEmpty, TreeItems } from "@zealakit/treeview-vue";
import type { TreeController } from "@zealakit/treeview-vue";

defineProps<{
  controller: TreeController;
}>();
</script>

<template>
  <Tree :controller="controller" class="${c.tree}">
    <TreeItems>
      <slot />
    </TreeItems>
    <TreeEmpty class="${c.treeEmpty}">No items</TreeEmpty>
  </Tree>
</template>
`,

    "progress-bar.vue": `<script setup lang="ts">
${styleImport}import {
  ProgressBar,
  ProgressBarIndicator,
  ProgressBarTrack,
} from "@zealakit/progress-vue";
</script>

<template>
  <ProgressBar class="${c.progressBar}" v-bind="$attrs">
    <ProgressBarTrack class="${c.progressBarTrack}">
      <ProgressBarIndicator class="${c.progressBarIndicator}" />
    </ProgressBarTrack>
  </ProgressBar>
</template>
`,

    "progress-circle.vue": `<script setup lang="ts">
${styleImport}import {
  ProgressCircle,
  ProgressCircleIndicator,
  ProgressCircleRing,
  ProgressCircleTrack,
} from "@zealakit/progress-vue";
</script>

<template>
  <ProgressCircle class="${c.progressCircle}" v-bind="$attrs">
    <ProgressCircleRing>
      <ProgressCircleTrack class="${c.progressCircleTrack}" />
      <ProgressCircleIndicator class="${c.progressCircleIndicator}" />
    </ProgressCircleRing>
  </ProgressCircle>
</template>
`,

    "stepper.vue": `<script setup lang="ts">
${styleImport}import { Stepper } from "@zealakit/progress-vue";
</script>

<template>
  <Stepper class="${c.stepper}" v-bind="$attrs">
    <slot />
  </Stepper>
</template>
`,
  };
}
