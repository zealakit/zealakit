import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderSvelteInputsFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "native-select.svelte": `<script lang="ts">
${styleImport}  import { NativeSelect } from "@zealakit/omniselect-svelte/native";
  import { ChevronDown } from "lucide-svelte";
  import type { Snippet } from "svelte";

  type Props = {
    children?: Snippet;
  };

  let { children }: Props = $props();
</script>

<!-- NativeSelect stays separate from the custom Select entrypoint -->
<NativeSelect.Root class="${c.nativeSelectRoot}">
  <NativeSelect.Control class="${c.nativeSelectControl}">
    {#if children}
      {@render children()}
    {/if}
  </NativeSelect.Control>
  <NativeSelect.Indicator class="${c.nativeSelectIndicator}">
    <ChevronDown class="${c.iconSm}" aria-hidden="true" />
  </NativeSelect.Indicator>
</NativeSelect.Root>
`,

    "select.svelte": `<script lang="ts">
${styleImport}  import { Select } from "@zealakit/omniselect-svelte/select";
  import { Check, ChevronDown } from "lucide-svelte";

  export type SelectOption = {
    value: string;
    label: string;
    disabled?: boolean;
  };

  type Props = {
    options: SelectOption[];
    placeholder?: string;
  };

  let { options, placeholder = "Select an option" }: Props = $props();
</script>

<Select.Root class="${c.selectRoot}">
  <Select.Trigger class="${c.selectTrigger}">
    <Select.Value {placeholder} />
    <Select.Indicator>
      <ChevronDown class="${c.iconSm}" aria-hidden="true" />
    </Select.Indicator>
  </Select.Trigger>
  <Select.Popover class="${c.selectPopover}">
    <Select.List>
      {#each options as option (option.value)}
        <Select.Item value={option.value} disabled={option.disabled} class="${c.selectItem}">
          <span>{option.label}</span>
          <Select.ItemIndicator>
            <Check class="${c.iconSm}" aria-hidden="true" />
          </Select.ItemIndicator>
        </Select.Item>
      {/each}
    </Select.List>
  </Select.Popover>
</Select.Root>
`,

    "pattern-input.svelte": `<script lang="ts">
${styleImport}  import { MaskedInput } from "@zealakit/pattern-input-svelte";

  type Props = {
    mask: string;
    placeholder?: string;
  };

  let { mask, placeholder }: Props = $props();
</script>

<MaskedInput {mask} {placeholder} class="${c.input}" />
`,

    "switch.svelte": `<script lang="ts">
${styleImport}  import { Switch, SwitchThumb } from "@zealakit/toggle-svelte";
  import type { ComponentProps } from "svelte";

  let props: ComponentProps<typeof Switch> = $props();
</script>

<Switch class="${c.switchRoot}" {...props}>
  <SwitchThumb class="${c.switchThumb}" />
</Switch>
`,

    "toggle-button.svelte": `<script lang="ts">
${styleImport}  import { ToggleButton } from "@zealakit/toggle-svelte";
  import type { ComponentProps, Snippet } from "svelte";

  type Props = ComponentProps<typeof ToggleButton> & { children?: Snippet };
  let { children, ...rest }: Props = $props();
</script>

<ToggleButton class="${c.toggleButton}" {...rest}>
  {#if children}
    {@render children()}
  {/if}
</ToggleButton>
`,
  };
}
