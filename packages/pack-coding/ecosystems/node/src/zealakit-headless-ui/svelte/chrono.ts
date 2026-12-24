import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderSvelteChronoFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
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
  };
}
