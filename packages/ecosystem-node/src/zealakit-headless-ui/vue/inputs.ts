import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderVueInputsFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "native-select.vue": `<script setup lang="ts">
${styleImport}import { NativeSelect } from "@zealakit/omniselect-vue/native";
import { ChevronDown } from "lucide-vue-next";
</script>

<template>
  <!-- NativeSelect stays separate from the custom Select entrypoint -->
  <NativeSelect.Root class="${c.nativeSelectRoot}">
    <NativeSelect.Control class="${c.nativeSelectControl}">
      <slot />
    </NativeSelect.Control>
    <NativeSelect.Indicator class="${c.nativeSelectIndicator}">
      <ChevronDown class="${c.iconSm}" aria-hidden="true" />
    </NativeSelect.Indicator>
  </NativeSelect.Root>
</template>
`,

    "select.vue": `<script setup lang="ts">
${styleImport}import { Select } from "@zealakit/omniselect-vue/select";
import { Check, ChevronDown } from "lucide-vue-next";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

defineProps<{
  options: SelectOption[];
  placeholder?: string;
}>();
</script>

<template>
  <Select.Root class="${c.selectRoot}">
    <Select.Trigger class="${c.selectTrigger}">
      <Select.Value :placeholder="placeholder ?? 'Select an option'" />
      <Select.Indicator>
        <ChevronDown class="${c.iconSm}" aria-hidden="true" />
      </Select.Indicator>
    </Select.Trigger>
    <Select.Popover class="${c.selectPopover}">
      <Select.List>
        <Select.Item
          v-for="option in options"
          :key="option.value"
          :value="option.value"
          :disabled="option.disabled"
          class="${c.selectItem}"
        >
          <span>{{ option.label }}</span>
          <Select.ItemIndicator>
            <Check class="${c.iconSm}" aria-hidden="true" />
          </Select.ItemIndicator>
        </Select.Item>
      </Select.List>
    </Select.Popover>
  </Select.Root>
</template>
`,

    "pattern-input.vue": `<script setup lang="ts">
${styleImport}import { MaskedInput } from "@zealakit/pattern-input-vue";

defineProps<{
  mask: string;
  placeholder?: string;
}>();
</script>

<template>
  <MaskedInput :mask="mask" :placeholder="placeholder" class="${c.input}" />
</template>
`,

    "switch.vue": `<script setup lang="ts">
${styleImport}import { Switch, SwitchThumb } from "@zealakit/toggle-vue";
</script>

<template>
  <Switch class="${c.switchRoot}" v-bind="$attrs">
    <SwitchThumb class="${c.switchThumb}" />
  </Switch>
</template>
`,

    "toggle-button.vue": `<script setup lang="ts">
${styleImport}import { ToggleButton } from "@zealakit/toggle-vue";
</script>

<template>
  <ToggleButton class="${c.toggleButton}" v-bind="$attrs">
    <slot />
  </ToggleButton>
</template>
`,
  };
}
