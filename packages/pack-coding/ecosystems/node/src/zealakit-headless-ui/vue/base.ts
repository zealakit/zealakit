import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderVueBaseFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "button.vue":
      mode === "sass"
        ? `<script setup lang="ts">
${styleImport}import { cn } from "${cnImportPath}";

export type ButtonVariant = "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const props = withDefaults(
  defineProps<{
    type?: "button" | "submit" | "reset";
    variant?: ButtonVariant;
    size?: ButtonSize;
    class?: string;
  }>(),
  {
    type: "button",
    variant: "default",
    size: "md",
  },
);
</script>

<template>
  <button
    :type="props.type"
    :class="cn('zk-button', \`zk-button--\${props.variant}\`, \`zk-button--\${props.size}\`, props.class)"
  >
    <slot />
  </button>
</template>
`
        : `<script setup lang="ts">
${styleImport}import { computed } from "vue";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "${cnImportPath}";

const buttonVariants = cva("${c.buttonBase}", {
  variants: {
    variant: {
      default: "${c.buttonDefault}",
      secondary: "${c.buttonSecondary}",
      outline: "${c.buttonOutline}",
      ghost: "${c.buttonGhost}",
      destructive: "${c.buttonDestructive}",
      link: "${c.buttonLink}",
    },
    size: {
      sm: "${c.buttonSm}",
      md: "${c.buttonMd}",
      lg: "${c.buttonLg}",
      icon: "${c.buttonIcon}",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "md",
  },
});

export type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;
export type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>;

const props = withDefaults(
  defineProps<{
    type?: "button" | "submit" | "reset";
    variant?: ButtonVariant;
    size?: ButtonSize;
    class?: string;
  }>(),
  {
    type: "button",
    variant: "default",
    size: "md",
  },
);

const buttonClass = computed(() =>
  cn(buttonVariants({ variant: props.variant, size: props.size }), props.class),
);
</script>

<template>
  <button :type="props.type" :class="buttonClass">
    <slot />
  </button>
</template>
`,

    "input.vue": `<script setup lang="ts">
${styleImport}import { computed } from "vue";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "${cnImportPath}";

const inputVariants = cva("${c.input}", {
  variants: {
    size: {
      sm: "${c.inputSm}",
      md: "${c.inputMd}",
      lg: "${c.inputLg}",
    },
  },
  defaultVariants: {
    size: "md",
  },
});

export type InputSize = NonNullable<VariantProps<typeof inputVariants>["size"]>;

const model = defineModel<string>();

const props = withDefaults(
  defineProps<{
    size?: InputSize;
    invalid?: boolean;
    class?: string;
  }>(),
  {
    size: "md",
    invalid: false,
  },
);

const inputClass = computed(() =>
  cn(inputVariants({ size: props.size }), props.invalid ? "${c.inputInvalid}" : "", props.class),
);
</script>

<template>
  <input v-model="model" :aria-invalid="props.invalid || undefined" :class="inputClass" />
</template>
`,

    "checkbox.vue": `<script setup lang="ts">
${styleImport}const model = defineModel<boolean>();

defineProps<{
  label?: string;
  disabled?: boolean;
}>();
</script>

<template>
  <label class="${c.checkboxLabel}">
    <input v-model="model" type="checkbox" :disabled="disabled" class="${c.checkboxInput}" />
    <span v-if="label">{{ label }}</span>
    <slot v-else />
  </label>
</template>
`,

    "radio-group.vue": `<script setup lang="ts">
${styleImport}export type RadioOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

const model = defineModel<string>();

defineProps<{
  name: string;
  options: RadioOption[];
}>();
</script>

<template>
  <div role="radiogroup" class="${c.radioGroup}">
    <label v-for="option in options" :key="option.value" class="${c.radioItem}">
      <input
        v-model="model"
        type="radio"
        :name="name"
        :value="option.value"
        :disabled="option.disabled"
        class="${c.radioInput}"
      />
      <span>{{ option.label }}</span>
    </label>
  </div>
</template>
`,
  };
}
