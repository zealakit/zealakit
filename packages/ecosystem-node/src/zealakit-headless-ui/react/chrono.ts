import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderReactChronoFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "calendar.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  Calendar as PrimitiveCalendar,
  CalendarCell as PrimitiveCalendarCell,
  CalendarMonthGrid as PrimitiveCalendarMonthGrid,
  CalendarNextButton as PrimitiveCalendarNextButton,
  CalendarPrevButton as PrimitiveCalendarPrevButton,
  CalendarTitle as PrimitiveCalendarTitle,
  CalendarTodayButton,
  CalendarViewButton,
  CalendarWeekdayHeader,
  MiniCalendar as PrimitiveMiniCalendar,
  MiniCalendarCell,
  MiniCalendarGrid,
  MiniCalendarNextButton as PrimitiveMiniCalendarNextButton,
  MiniCalendarPrevButton as PrimitiveMiniCalendarPrevButton,
  MiniCalendarTitle,
  MiniCalendarWeekdayHeader,
} from "@zealakit/chrono-react/calendar";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

export function Calendar({ className, ...props }: ComponentPropsWithoutRef<typeof PrimitiveCalendar>) {
  return <PrimitiveCalendar className={cn("${c.calendar}", className)} {...props} />;
}

export function CalendarTitle({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveCalendarTitle>) {
  return (
    <PrimitiveCalendarTitle className={cn("${c.calendarTitle}", className)} {...props} />
  );
}

export function CalendarPrevButton({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveCalendarPrevButton>) {
  return (
    <PrimitiveCalendarPrevButton
      aria-label="Previous period"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <ChevronLeft className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveCalendarPrevButton>
  );
}

export function CalendarNextButton({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveCalendarNextButton>) {
  return (
    <PrimitiveCalendarNextButton
      aria-label="Next period"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <ChevronRight className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveCalendarNextButton>
  );
}

export function CalendarMonthGrid({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveCalendarMonthGrid>) {
  return (
    <PrimitiveCalendarMonthGrid className={cn("${c.calendarGrid}", className)} {...props} />
  );
}

export function CalendarCell({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveCalendarCell>) {
  return (
    <PrimitiveCalendarCell className={cn("${c.calendarCell}", className)} {...props} />
  );
}

export function MiniCalendar({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveMiniCalendar>) {
  return <PrimitiveMiniCalendar className={cn("${c.datePanel}", className)} {...props} />;
}

export function MiniCalendarPrevButton({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveMiniCalendarPrevButton>) {
  return (
    <PrimitiveMiniCalendarPrevButton
      aria-label="Previous month"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <ChevronLeft className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveMiniCalendarPrevButton>
  );
}

export function MiniCalendarNextButton({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveMiniCalendarNextButton>) {
  return (
    <PrimitiveMiniCalendarNextButton
      aria-label="Next month"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <ChevronRight className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveMiniCalendarNextButton>
  );
}

export {
  CalendarTodayButton,
  CalendarViewButton,
  CalendarWeekdayHeader,
  MiniCalendarCell,
  MiniCalendarGrid,
  MiniCalendarTitle,
  MiniCalendarWeekdayHeader,
};
`,

    "date-picker.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  DatePicker,
  DatePickerContent as PrimitiveDatePickerContent,
  DatePickerInput as PrimitiveDatePickerInput,
  DatePickerTrigger as PrimitiveDatePickerTrigger,
  DateRangePicker,
  DateRangePickerContent as PrimitiveDateRangePickerContent,
  DateRangePickerInput as PrimitiveDateRangePickerInput,
  DateRangePickerTrigger as PrimitiveDateRangePickerTrigger,
  type PickerContentProps,
  type PickerTriggerProps,
} from "@zealakit/chrono-picker-react";
import { Calendar as CalendarIcon } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

export function DatePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDatePickerInput>) {
  return <PrimitiveDatePickerInput className={cn("${c.dateInput}", className)} {...props} />;
}

export function DatePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveDatePickerTrigger
      aria-label="Open date picker"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <CalendarIcon className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveDatePickerTrigger>
  );
}

export function DatePickerContent({ className, ...props }: PickerContentProps) {
  return <PrimitiveDatePickerContent className={cn("${c.datePanel}", className)} {...props} />;
}

export function DateRangePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDateRangePickerInput>) {
  return (
    <PrimitiveDateRangePickerInput className={cn("${c.dateInput}", className)} {...props} />
  );
}

export function DateRangePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveDateRangePickerTrigger
      aria-label="Open date range picker"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <CalendarIcon className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveDateRangePickerTrigger>
  );
}

export function DateRangePickerContent({ className, ...props }: PickerContentProps) {
  return (
    <PrimitiveDateRangePickerContent className={cn("${c.datePanel}", className)} {...props} />
  );
}

export const DatePickerRoot = DatePicker.Root;
export const DatePickerPanel = DatePicker.Panel;
export const DateRangePickerRoot = DateRangePicker.Root;
export const DateRangePickerPanel = DateRangePicker.Panel;
export { DatePicker, DateRangePicker };
`,

    "time-picker.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  type PickerContentProps,
  type PickerTriggerProps,
  TimePicker,
  TimePickerContent as PrimitiveTimePickerContent,
  TimePickerInput as PrimitiveTimePickerInput,
  TimePickerTrigger as PrimitiveTimePickerTrigger,
  TimeRangePicker,
  TimeRangePickerContent as PrimitiveTimeRangePickerContent,
  TimeRangePickerInput as PrimitiveTimeRangePickerInput,
  TimeRangePickerTrigger as PrimitiveTimeRangePickerTrigger,
} from "@zealakit/chrono-picker-react";
import { Clock } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

export function TimePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveTimePickerInput>) {
  return <PrimitiveTimePickerInput className={cn("${c.dateInput}", className)} {...props} />;
}

export function TimePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveTimePickerTrigger
      aria-label="Open time picker"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <Clock className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveTimePickerTrigger>
  );
}

export function TimePickerContent({ className, ...props }: PickerContentProps) {
  return <PrimitiveTimePickerContent className={cn("${c.timePanel}", className)} {...props} />;
}

export function TimeRangePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveTimeRangePickerInput>) {
  return (
    <PrimitiveTimeRangePickerInput className={cn("${c.dateInput}", className)} {...props} />
  );
}

export function TimeRangePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveTimeRangePickerTrigger
      aria-label="Open time range picker"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <Clock className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveTimeRangePickerTrigger>
  );
}

export function TimeRangePickerContent({ className, ...props }: PickerContentProps) {
  return (
    <PrimitiveTimeRangePickerContent className={cn("${c.timePanel}", className)} {...props} />
  );
}

export const TimePickerRoot = TimePicker.Root;
export const TimePickerPanel = TimePicker.Panel;
export const TimeRangePickerRoot = TimeRangePicker.Root;
export const TimeRangePickerPanel = TimeRangePicker.Panel;
export { TimePicker, TimeRangePicker };
`,

    "datetime-picker.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  DateTimePicker,
  DateTimePickerContent as PrimitiveDateTimePickerContent,
  DateTimePickerInput as PrimitiveDateTimePickerInput,
  DateTimePickerTrigger as PrimitiveDateTimePickerTrigger,
  DateTimeRangePicker,
  DateTimeRangePickerContent as PrimitiveDateTimeRangePickerContent,
  DateTimeRangePickerInput as PrimitiveDateTimeRangePickerInput,
  DateTimeRangePickerTrigger as PrimitiveDateTimeRangePickerTrigger,
  type PickerContentProps,
  type PickerTriggerProps,
} from "@zealakit/chrono-picker-react";
import { CalendarClock } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

export function DateTimePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDateTimePickerInput>) {
  return (
    <PrimitiveDateTimePickerInput className={cn("${c.dateInput}", className)} {...props} />
  );
}

export function DateTimePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveDateTimePickerTrigger
      aria-label="Open date and time picker"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <CalendarClock className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveDateTimePickerTrigger>
  );
}

export function DateTimePickerContent({ className, ...props }: PickerContentProps) {
  return (
    <PrimitiveDateTimePickerContent className={cn("${c.datetimePanel}", className)} {...props} />
  );
}

export function DateTimeRangePickerInput({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDateTimeRangePickerInput>) {
  return (
    <PrimitiveDateTimeRangePickerInput
      className={cn("${c.dateInput}", className)}
      {...props}
    />
  );
}

export function DateTimeRangePickerTrigger({ className, children, ...props }: PickerTriggerProps) {
  return (
    <PrimitiveDateTimeRangePickerTrigger
      aria-label="Open date and time range picker"
      className={cn("${c.dateNavButton}", className)}
      {...props}
    >
      {children ?? <CalendarClock className="${c.iconSm}" aria-hidden="true" />}
    </PrimitiveDateTimeRangePickerTrigger>
  );
}

export function DateTimeRangePickerContent({ className, ...props }: PickerContentProps) {
  return (
    <PrimitiveDateTimeRangePickerContent
      className={cn("${c.datetimePanel}", className)}
      {...props}
    />
  );
}

export const DateTimePickerRoot = DateTimePicker.Root;
export const DateTimePickerPanel = DateTimePicker.Panel;
export const DateTimeRangePickerRoot = DateTimeRangePicker.Root;
export const DateTimeRangePickerPanel = DateTimeRangePicker.Panel;
export { DateTimePicker, DateTimeRangePicker };
`,
  };
}
