import {
  getHeadlessClasses,
  type HeadlessCssMode,
  renderCnHelper,
  stylesheetFilename,
} from "./styles.js";

export function renderSvelteHeadlessFiles(mode: HeadlessCssMode): Record<string, string> {
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const styleImport = sheet ? `  import "./${sheet}";\n` : "";

  return {
    "cn.ts": renderCnHelper(mode),

    "button.svelte":
      mode === "sass"
        ? `<script lang="ts">
${styleImport}  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import { cn } from "./cn";

  export type ButtonVariant = "default" | "outline" | "ghost" | "destructive";
  export type ButtonSize = "sm" | "md" | "lg";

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
${styleImport}  import type { HTMLInputAttributes } from "svelte/elements";
  import { cn } from "./cn";

  type Props = HTMLInputAttributes & {
    value?: string;
  };

  let { value = $bindable(""), class: className, ...rest }: Props = $props();
</script>

<input bind:value class={cn("${c.input}", className)} {...rest} />
`,

    "checkbox.svelte": `<script lang="ts">
${styleImport}  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import { cn } from "./cn";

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

    "overlay-dialog.svelte": `<script lang="ts">
${styleImport}  import {
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
  } from "@zealakit/overlay-svelte";
  import { X } from "lucide-svelte";
  import type { Snippet } from "svelte";

  type Props = {
    title?: string;
    description?: string;
    trigger?: Snippet;
    children?: Snippet;
  };

  let { title, description, trigger, children }: Props = $props();
</script>

<Dialog>
  {#if trigger}
    <DialogTrigger>{@render trigger()}</DialogTrigger>
  {/if}
  <DialogBackdrop class="${c.backdrop}" />
  <DialogContent class="${c.dialogContent}">
    {#if title || description}
      <DialogHeader class="${c.dialogHeader}">
        {#if title}
          <DialogTitle class="${c.dialogTitle}">{title}</DialogTitle>
        {/if}
        {#if description}
          <DialogDescription class="${c.dialogDescription}">{description}</DialogDescription>
        {/if}
      </DialogHeader>
    {/if}
    {#if children}
      {@render children()}
    {/if}
    <DialogClose aria-label="Close" class="${c.dialogClose}">
      <X class="${c.iconSm}" aria-hidden="true" />
    </DialogClose>
  </DialogContent>
</Dialog>
`,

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

    "calendar.svelte": `<script lang="ts">
${styleImport}  import {
    Calendar,
    CalendarMonthGrid,
    CalendarNextButton,
    CalendarPrevButton,
    CalendarTitle,
  } from "@zealakit/chrono-svelte/calendar";
  import { ChevronLeft, ChevronRight } from "lucide-svelte";
  import type { Snippet } from "svelte";

  type Props = {
    children?: Snippet;
  };

  let { children }: Props = $props();
</script>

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
  {#if children}
    {@render children()}
  {/if}
</Calendar>
`,

    "date-picker.svelte": `<script lang="ts">
${styleImport}  import {
    DatePickerContent,
    DatePickerInput,
    DatePickerPanel,
    DatePickerRoot,
    DatePickerTrigger,
  } from "@zealakit/chrono-picker-svelte";
  import { Calendar as CalendarIcon } from "lucide-svelte";
</script>

<DatePickerRoot>
  <DatePickerInput class="${c.dateInput}" />
  <DatePickerTrigger aria-label="Open date picker" class="${c.dateNavButton}">
    <CalendarIcon class="${c.iconSm}" aria-hidden="true" />
  </DatePickerTrigger>
  <DatePickerContent class="${c.datePanel}">
    <DatePickerPanel />
  </DatePickerContent>
</DatePickerRoot>
`,

    "time-picker.svelte": `<script lang="ts">
${styleImport}  import {
    TimePickerContent,
    TimePickerInput,
    TimePickerPanel,
    TimePickerRoot,
    TimePickerTrigger,
  } from "@zealakit/chrono-picker-svelte";
  import { Clock } from "lucide-svelte";
</script>

<TimePickerRoot>
  <TimePickerInput class="${c.dateInput}" />
  <TimePickerTrigger aria-label="Open time picker" class="${c.dateNavButton}">
    <Clock class="${c.iconSm}" aria-hidden="true" />
  </TimePickerTrigger>
  <TimePickerContent class="${c.timePanel}">
    <TimePickerPanel />
  </TimePickerContent>
</TimePickerRoot>
`,

    "datetime-picker.svelte": `<script lang="ts">
${styleImport}  import {
    DateTimePickerContent,
    DateTimePickerInput,
    DateTimePickerPanel,
    DateTimePickerRoot,
    DateTimePickerTrigger,
  } from "@zealakit/chrono-picker-svelte";
  import { CalendarClock } from "lucide-svelte";
</script>

<DateTimePickerRoot>
  <DateTimePickerInput class="${c.dateInput}" />
  <DateTimePickerTrigger aria-label="Open date and time picker" class="${c.dateNavButton}">
    <CalendarClock class="${c.iconSm}" aria-hidden="true" />
  </DateTimePickerTrigger>
  <DateTimePickerContent class="${c.datetimePanel}">
    <DateTimePickerPanel />
  </DateTimePickerContent>
</DateTimePickerRoot>
`,

    "datagrid.svelte": `<script lang="ts">
${styleImport}  import { DataGrid } from "@zealakit/datagrid-svelte";
  import type { ComponentProps } from "svelte";

  let props: ComponentProps<typeof DataGrid> = $props();
</script>

<div class="${c.dataGrid}">
  <DataGrid {...props} />
</div>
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

    "index.ts": `export { default as Button } from "./button.svelte";
export { default as CalendarView } from "./calendar.svelte";
export { default as Checkbox } from "./checkbox.svelte";
export { cn } from "./cn";
export { default as DataGridView } from "./datagrid.svelte";
export { default as DatePickerField } from "./date-picker.svelte";
export { default as DateTimePickerField } from "./datetime-picker.svelte";
export { default as DisclosureAccordion } from "./disclosure-accordion.svelte";
export { default as Input } from "./input.svelte";
export { default as NativeSelectField } from "./native-select.svelte";
export { default as NoticeAlert } from "./notice-alert.svelte";
export { default as NoticeToaster } from "./notice-toaster.svelte";
export { default as OverlayDialog } from "./overlay-dialog.svelte";
export { default as PatternInputField } from "./pattern-input.svelte";
export { default as ProgressBarField } from "./progress-bar.svelte";
export { default as ProgressCircleField } from "./progress-circle.svelte";
export { default as RadioGroup } from "./radio-group.svelte";
export { default as SelectField } from "./select.svelte";
export { default as StepperField } from "./stepper.svelte";
export { default as SwitchField } from "./switch.svelte";
export { default as TimePickerField } from "./time-picker.svelte";
export { default as ToggleButtonField } from "./toggle-button.svelte";
export { default as TreeView } from "./treeview.svelte";
export { createDataGrid } from "@zealakit/datagrid-svelte";
export { toast, useToasts } from "@zealakit/notice-svelte";
export { createTree } from "@zealakit/treeview-svelte";
`,
  };
}
