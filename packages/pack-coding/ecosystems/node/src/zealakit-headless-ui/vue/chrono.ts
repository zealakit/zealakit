import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderVueChronoFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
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
  };
}
