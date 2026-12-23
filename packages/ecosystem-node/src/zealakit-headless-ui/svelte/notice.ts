import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderSvelteNoticeFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "notice-alert.svelte": `<script lang="ts">
${styleImport}  import { AlertClose, AlertDescription, AlertRoot, AlertTitle } from "@zealakit/notice-svelte";
  import { Info, X } from "lucide-svelte";
  import type { Snippet } from "svelte";

  type Props = {
    title?: string;
    dismissible?: boolean;
    children?: Snippet;
  };

  let { title, dismissible = false, children }: Props = $props();
</script>

<!-- Alert stays decoupled from @zealakit/overlay -->
<AlertRoot class="${c.alert}">
  <Info class="${c.iconSm}" aria-hidden="true" />
  <div>
    {#if title}
      <AlertTitle class="${c.alertTitle}">{title}</AlertTitle>
    {/if}
    <AlertDescription class="${c.alertDescription}">
      {#if children}
        {@render children()}
      {/if}
    </AlertDescription>
  </div>
  {#if dismissible}
    <AlertClose aria-label="Dismiss alert" class="${c.alertClose}">
      <X class="${c.iconSm}" aria-hidden="true" />
    </AlertClose>
  {/if}
</AlertRoot>
`,

    "notice-toaster.svelte": `<script lang="ts">
${styleImport}  import { ToastRegion } from "@zealakit/notice-svelte";
</script>

<ToastRegion class="${c.toastRegion}" />
`,
  };
}
