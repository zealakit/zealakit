import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderSvelteDisplayFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "disclosure-accordion.svelte": `<script lang="ts">
${styleImport}  import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
  } from "@zealakit/disclosure-svelte";
  import { ChevronDown } from "lucide-svelte";

  export type AccordionEntry = {
    value: string;
    title: string;
    content: string;
  };

  type Props = {
    items: AccordionEntry[];
  };

  let { items }: Props = $props();
</script>

<Accordion class="${c.accordion}">
  {#each items as item (item.value)}
    <AccordionItem value={item.value} class="${c.accordionItem}">
      <AccordionTrigger class="${c.accordionTrigger}">
        <span>{item.title}</span>
        <ChevronDown class="${c.iconChevron}" aria-hidden="true" />
      </AccordionTrigger>
      <AccordionContent class="${c.accordionContent}">{item.content}</AccordionContent>
    </AccordionItem>
  {/each}
</Accordion>
`,

    "treeview.svelte": `<script lang="ts">
${styleImport}  import { Tree, TreeEmpty, TreeItems } from "@zealakit/treeview-svelte";
  import type { TreeController } from "@zealakit/treeview-svelte";
  import type { Snippet } from "svelte";

  type Props = {
    controller: TreeController;
    children?: Snippet;
  };

  let { controller, children }: Props = $props();
</script>

<Tree {controller} class="${c.tree}">
  <TreeItems>
    {#if children}
      {@render children()}
    {/if}
  </TreeItems>
  <TreeEmpty class="${c.treeEmpty}">No items</TreeEmpty>
</Tree>
`,

    "progress-bar.svelte": `<script lang="ts">
${styleImport}  import {
    ProgressBar,
    ProgressBarIndicator,
    ProgressBarTrack,
  } from "@zealakit/progress-svelte";
  import type { ComponentProps } from "svelte";

  let props: ComponentProps<typeof ProgressBar> = $props();
</script>

<ProgressBar class="${c.progressBar}" {...props}>
  <ProgressBarTrack class="${c.progressBarTrack}">
    <ProgressBarIndicator class="${c.progressBarIndicator}" />
  </ProgressBarTrack>
</ProgressBar>
`,

    "progress-circle.svelte": `<script lang="ts">
${styleImport}  import {
    ProgressCircle,
    ProgressCircleIndicator,
    ProgressCircleRing,
    ProgressCircleTrack,
  } from "@zealakit/progress-svelte";
  import type { ComponentProps } from "svelte";

  let props: ComponentProps<typeof ProgressCircle> = $props();
</script>

<ProgressCircle class="${c.progressCircle}" {...props}>
  <ProgressCircleRing>
    <ProgressCircleTrack class="${c.progressCircleTrack}" />
    <ProgressCircleIndicator class="${c.progressCircleIndicator}" />
  </ProgressCircleRing>
</ProgressCircle>
`,

    "stepper.svelte": `<script lang="ts">
${styleImport}  import { Stepper } from "@zealakit/progress-svelte";
  import type { ComponentProps, Snippet } from "svelte";

  type Props = ComponentProps<typeof Stepper> & { children?: Snippet };
  let { children, ...rest }: Props = $props();
</script>

<Stepper class="${c.stepper}" {...rest}>
  {#if children}
    {@render children()}
  {/if}
</Stepper>
`,
  };
}
