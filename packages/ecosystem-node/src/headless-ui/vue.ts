import {
  getHeadlessClasses,
  type HeadlessCssMode,
  renderCnHelper,
  stylesheetFilename,
} from "./styles.js";

export function renderVueHeadlessFiles(mode: HeadlessCssMode): Record<string, string> {
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const styleImport = sheet ? `import "./${sheet}";\n` : "";

  return {
    "cn.ts": renderCnHelper(mode),

    "button.vue":
      mode === "sass"
        ? `<script setup lang="ts">
${styleImport}import { cn } from "./cn";

export type ButtonVariant = "default" | "outline" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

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
import { cn } from "./cn";

const buttonVariants = cva("${c.buttonBase}", {
  variants: {
    variant: {
      default: "${c.buttonDefault}",
      outline: "${c.buttonOutline}",
      ghost: "${c.buttonGhost}",
      destructive: "${c.buttonDestructive}",
    },
    size: {
      sm: "${c.buttonSm}",
      md: "${c.buttonMd}",
      lg: "${c.buttonLg}",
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
${styleImport}const model = defineModel<string>();
</script>

<template>
  <input v-model="model" class="${c.input}" />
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

    "calendar.vue": `<script setup lang="ts">
${styleImport}import {
  Calendar,
  CalendarMonthGrid,
  CalendarNextButton,
  CalendarPrevButton,
  CalendarTitle,
} from "@zealakit/chrono-vue/calendar";
import { ChevronLeft, ChevronRight } from "lucide-vue-next";
</script>

<template>
  <Calendar class="${c.calendar}">
    <div class="${c.calendarHeader}">
      <CalendarPrevButton aria-label="Previous period" class="${c.dateNavButton}">
        <ChevronLeft class="${c.iconSm}" aria-hidden="true" />
      </CalendarPrevButton>
      <CalendarTitle class="${c.calendarTitle}" />
      <CalendarNextButton aria-label="Next period" class="${c.dateNavButton}">
        <ChevronRight class="${c.iconSm}" aria-hidden="true" />
      </CalendarNextButton>
    </div>
    <CalendarMonthGrid class="${c.calendarGrid}" />
    <slot />
  </Calendar>
</template>
`,

    "date-picker.vue": `<script setup lang="ts">
${styleImport}import {
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerPanel,
  DatePickerTrigger,
} from "@zealakit/chrono-picker-vue";
import { Calendar as CalendarIcon } from "lucide-vue-next";
</script>

<template>
  <DatePicker.Root>
    <DatePickerInput class="${c.dateInput}" />
    <DatePickerTrigger aria-label="Open date picker" class="${c.dateNavButton}">
      <CalendarIcon class="${c.iconSm}" aria-hidden="true" />
    </DatePickerTrigger>
    <DatePickerContent class="${c.datePanel}">
      <DatePickerPanel />
    </DatePickerContent>
  </DatePicker.Root>
</template>
`,

    "time-picker.vue": `<script setup lang="ts">
${styleImport}import {
  TimePicker,
  TimePickerContent,
  TimePickerInput,
  TimePickerPanel,
  TimePickerTrigger,
} from "@zealakit/chrono-picker-vue";
import { Clock } from "lucide-vue-next";
</script>

<template>
  <TimePicker.Root>
    <TimePickerInput class="${c.dateInput}" />
    <TimePickerTrigger aria-label="Open time picker" class="${c.dateNavButton}">
      <Clock class="${c.iconSm}" aria-hidden="true" />
    </TimePickerTrigger>
    <TimePickerContent class="${c.timePanel}">
      <TimePickerPanel />
    </TimePickerContent>
  </TimePicker.Root>
</template>
`,

    "datetime-picker.vue": `<script setup lang="ts">
${styleImport}import {
  DateTimePicker,
  DateTimePickerContent,
  DateTimePickerInput,
  DateTimePickerPanel,
  DateTimePickerTrigger,
} from "@zealakit/chrono-picker-vue";
import { CalendarClock } from "lucide-vue-next";
</script>

<template>
  <DateTimePicker.Root>
    <DateTimePickerInput class="${c.dateInput}" />
    <DateTimePickerTrigger aria-label="Open date and time picker" class="${c.dateNavButton}">
      <CalendarClock class="${c.iconSm}" aria-hidden="true" />
    </DateTimePickerTrigger>
    <DateTimePickerContent class="${c.datetimePanel}">
      <DateTimePickerPanel />
    </DateTimePickerContent>
  </DateTimePicker.Root>
</template>
`,

    "datagrid.vue": `<script setup lang="ts">
${styleImport}import { DataGrid } from "@zealakit/datagrid-vue";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <div class="${c.dataGrid}">
    <DataGrid v-bind="$attrs" />
  </div>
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

    "index.ts": `export { default as Button } from "./button.vue";
export { default as CalendarView } from "./calendar.vue";
export { default as Checkbox } from "./checkbox.vue";
export { cn } from "./cn";
export { default as DataGridView } from "./datagrid.vue";
export { default as DatePickerField } from "./date-picker.vue";
export { default as DateTimePickerField } from "./datetime-picker.vue";
export { default as DisclosureAccordion } from "./disclosure-accordion.vue";
export { default as Input } from "./input.vue";
export { default as NativeSelectField } from "./native-select.vue";
export { default as NoticeAlert } from "./notice-alert.vue";
export { default as NoticeToaster } from "./notice-toaster.vue";
export { default as OverlayDialog } from "./overlay-dialog.vue";
export { default as PatternInputField } from "./pattern-input.vue";
export { default as ProgressBarField } from "./progress-bar.vue";
export { default as ProgressCircleField } from "./progress-circle.vue";
export { default as RadioGroup } from "./radio-group.vue";
export { default as SelectField } from "./select.vue";
export { default as StepperField } from "./stepper.vue";
export { default as SwitchField } from "./switch.vue";
export { default as TimePickerField } from "./time-picker.vue";
export { default as ToggleButtonField } from "./toggle-button.vue";
export { default as TreeView } from "./treeview.vue";
export { createDataGrid } from "@zealakit/datagrid-vue";
export { toast, useToasts } from "@zealakit/notice-vue";
export { useTree } from "@zealakit/treeview-vue";
`,
  };
}
