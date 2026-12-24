import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderSvelteBaseFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "button.svelte":
      mode === "sass"
        ? `<script lang="ts">
${styleImport}  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import { cn } from "${cnImportPath}";

  export type ButtonVariant = "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  export type ButtonSize = "sm" | "md" | "lg" | "icon";

  type Props = HTMLButtonAttributes & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    children?: Snippet;
  };

  let {
    type = "button",
    variant = "default",
    size = "md",
    class: className = "",
    children,
    ...rest
  }: Props = $props();
</script>

<button
  {type}
  class={cn("zk-button", \`zk-button--\${variant}\`, \`zk-button--\${size}\`, className)}
  {...rest}
>
  {#if children}
    {@render children()}
  {/if}
</button>
`
        : `<script lang="ts">
${styleImport}  import { cva, type VariantProps } from "class-variance-authority";
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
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

  type Props = HTMLButtonAttributes &
    VariantProps<typeof buttonVariants> & {
      children?: Snippet;
    };

  let {
    type = "button",
    variant = "default",
    size = "md",
    class: className = "",
    children,
    ...rest
  }: Props = $props();
</script>

<button
  {type}
  class={cn(buttonVariants({ variant, size }), className)}
  {...rest}
>
  {#if children}
    {@render children()}
  {/if}
</button>
`,

    "input.svelte": `<script lang="ts">
${styleImport}  import { cva, type VariantProps } from "class-variance-authority";
  import type { HTMLInputAttributes } from "svelte/elements";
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

  type Props = Omit<HTMLInputAttributes, "size"> & {
    value?: string;
    size?: InputSize;
    invalid?: boolean;
  };

  let { value = $bindable(""), size = "md", invalid = false, class: className, ...rest }: Props = $props();
</script>

<input
  bind:value
  aria-invalid={invalid || rest["aria-invalid"] || undefined}
  class={cn(inputVariants({ size }), invalid ? "${c.inputInvalid}" : "", className)}
  {...rest}
/>
`,

    "checkbox.svelte": `<script lang="ts">
${styleImport}  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import { cn } from "${cnImportPath}";

  type Props = Omit<HTMLInputAttributes, "type"> & {
    checked?: boolean;
    label?: string;
    children?: Snippet;
  };

  let { checked = $bindable(false), label, class: className, children, ...rest }: Props = $props();
</script>

<label class={cn("${c.checkboxLabel}", className)}>
  <input bind:checked type="checkbox" class="${c.checkboxInput}" {...rest} />
  {#if label}
    <span>{label}</span>
  {:else if children}
    {@render children()}
  {/if}
</label>
`,

    "radio-group.svelte": `<script lang="ts">
${styleImport}  export type RadioOption = {
    value: string;
    label: string;
    disabled?: boolean;
  };

  type Props = {
    name: string;
    options: RadioOption[];
    value?: string;
  };

  let { name, options, value = $bindable("") }: Props = $props();
</script>

<div role="radiogroup" class="${c.radioGroup}">
  {#each options as option (option.value)}
    <label class="${c.radioItem}">
      <input
        bind:group={value}
        type="radio"
        {name}
        value={option.value}
        disabled={option.disabled}
        class="${c.radioInput}"
      />
      <span>{option.label}</span>
    </label>
  {/each}
</div>
`,
  };
}
