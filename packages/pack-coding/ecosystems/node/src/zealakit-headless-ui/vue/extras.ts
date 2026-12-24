import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderVueBaseExtraFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const styleImport = sheet ? `import "./${sheet}";\n` : "";

  return {
    "textarea.vue": `<script setup lang="ts">
${styleImport}import { cn } from "${cnImportPath}";

const model = defineModel<string>();

const props = withDefaults(
  defineProps<{
    invalid?: boolean;
    class?: string;
  }>(),
  { invalid: false },
);
</script>

<template>
  <textarea
    v-model="model"
    :aria-invalid="props.invalid || undefined"
    :class="cn('${c.textarea}', props.class)"
  />
</template>
`,
    "badge.vue": `<script setup lang="ts">
${styleImport}import { computed } from "vue";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "${cnImportPath}";

const badgeVariants = cva("${c.badgeBase}", {
  variants: {
    variant: {
      default: "${c.badgeDefault}",
      secondary: "${c.badgeSecondary}",
      destructive: "${c.badgeDestructive}",
      outline: "${c.badgeOutline}",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

const props = withDefaults(
  defineProps<{
    variant?: BadgeVariant;
    class?: string;
  }>(),
  { variant: "default" },
);

const badgeClass = computed(() => cn(badgeVariants({ variant: props.variant }), props.class));
</script>

<template>
  <span :class="badgeClass"><slot /></span>
</template>
`,
    "card.vue": `<script setup lang="ts">
${styleImport}import { cn } from "${cnImportPath}";

const props = defineProps<{
  title?: string;
  description?: string;
  class?: string;
}>();
</script>

<template>
  <div :class="cn('${c.card}', props.class)">
    <div v-if="title || description || $slots.header" class="${c.cardHeader}">
      <slot name="header">
        <h3 v-if="title" class="${c.cardTitle}">{{ title }}</h3>
        <p v-if="description" class="${c.cardDescription}">{{ description }}</p>
      </slot>
    </div>
    <div class="${c.cardContent}">
      <slot />
    </div>
    <div v-if="$slots.footer" class="${c.cardFooter}">
      <slot name="footer" />
    </div>
  </div>
</template>
`,
    "field-error.vue": `<script setup lang="ts">
${styleImport}import { cn } from "${cnImportPath}";

const props = defineProps<{
  message?: string | null;
  class?: string;
}>();
</script>

<template>
  <p v-if="props.message || $slots.default" role="alert" :class="cn('${c.fieldError}', props.class)">
    <slot>{{ props.message }}</slot>
  </p>
</template>
`,
  };
}

export function renderVueOverlayExtraFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const styleImport = sheet ? `import "./${sheet}";\n` : "";

  return {
    "dialog.vue": `<script setup lang="ts">
import OverlayDialog from "./overlay-dialog.vue";

defineProps<{
  title?: string;
  description?: string;
}>();
</script>

<template>
  <OverlayDialog :title="title" :description="description">
    <template v-if="$slots.trigger" #trigger><slot name="trigger" /></template>
    <slot />
  </OverlayDialog>
</template>
`,
    "sheet.vue": `<script setup lang="ts">
${styleImport}import { computed } from "vue";
import {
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
import { cn } from "${cnImportPath}";

export type SheetSide = "left" | "right" | "top" | "bottom";
export type SheetSize = "sm" | "md" | "lg";

const props = withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    side?: SheetSide;
    size?: SheetSize;
    class?: string;
  }>(),
  { side: "right", size: "md" },
);

const sideClasses: Record<SheetSide, string> = {
  right: "${c.sheetRight}",
  left: "${c.sheetLeft}",
  top: "${c.sheetTop}",
  bottom: "${c.sheetBottom}",
};
const sizeClasses: Record<SheetSize, string> = {
  sm: "${c.sheetSm}",
  md: "${c.sheetMd}",
  lg: "${c.sheetLg}",
};
const panelClass = computed(() =>
  cn(
    "${c.sheetBase}",
    sideClasses[props.side],
    props.side === "left" || props.side === "right" ? sizeClasses[props.size] : "",
    props.class,
  ),
);
</script>

<template>
  <Dialog>
    <DialogTrigger v-if="$slots.trigger">
      <slot name="trigger" />
    </DialogTrigger>
    <DialogPortal>
      <DialogBackdrop class="${c.backdrop}" />
      <DialogContent :class="panelClass">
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

export function renderVueNoticeExtraFiles(): Record<string, string> {
  return {
    "toast.vue": `<script setup lang="ts">
import NoticeToaster from "./notice-toaster.vue";
</script>

<template>
  <NoticeToaster />
</template>
`,
  };
}
