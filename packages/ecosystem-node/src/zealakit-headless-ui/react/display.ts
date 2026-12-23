import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderReactDisplayFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "disclosure.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  Accordion as PrimitiveAccordion,
  AccordionContent as PrimitiveAccordionContent,
  type AccordionContentProps,
  AccordionItem as PrimitiveAccordionItem,
  type AccordionItemProps,
  type AccordionProps,
  AccordionTrigger as PrimitiveAccordionTrigger,
  type AccordionTriggerProps,
  Collapsible,
  CollapsibleContent as PrimitiveCollapsibleContent,
  type CollapsibleContentProps,
  CollapsibleTrigger as PrimitiveCollapsibleTrigger,
  type CollapsibleTriggerProps,
} from "@zealakit/disclosure-react";
import { ChevronDown } from "lucide-react";

export function Accordion({ className, ...props }: AccordionProps) {
  return <PrimitiveAccordion className={cn("${c.accordion}", className)} {...props} />;
}

export function AccordionItem({ className, ...props }: AccordionItemProps) {
  return <PrimitiveAccordionItem className={cn("${c.accordionItem}", className)} {...props} />;
}

export function AccordionTrigger({ className, children, ...props }: AccordionTriggerProps) {
  return (
    <PrimitiveAccordionTrigger
      className={cn("${c.accordionTrigger}", className)}
      {...props}
    >
      <span>{children}</span>
      <ChevronDown className="${c.iconChevron}" aria-hidden="true" />
    </PrimitiveAccordionTrigger>
  );
}

export function AccordionContent({ className, ...props }: AccordionContentProps) {
  return (
    <PrimitiveAccordionContent
      className={cn("${c.accordionContent}", className)}
      {...props}
    />
  );
}

export function CollapsibleTrigger({ className, children, ...props }: CollapsibleTriggerProps) {
  return (
    <PrimitiveCollapsibleTrigger
      className={cn("${c.collapsibleTrigger}", className)}
      {...props}
    >
      <span>{children}</span>
      <ChevronDown className="${c.iconChevron}" aria-hidden="true" />
    </PrimitiveCollapsibleTrigger>
  );
}

export function CollapsibleContent({ className, ...props }: CollapsibleContentProps) {
  return (
    <PrimitiveCollapsibleContent
      className={cn("${c.collapsibleContent}", className)}
      {...props}
    />
  );
}

export { Collapsible };
`,

    "treeview.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  Tree as PrimitiveTree,
  TreeEmpty as PrimitiveTreeEmpty,
  TreeItem as PrimitiveTreeItem,
  TreeItemLabel as PrimitiveTreeItemLabel,
  type TreeItemProps,
  TreeItems,
  TreeItemToggle as PrimitiveTreeItemToggle,
  type TreeProps,
  useTree,
} from "@zealakit/treeview-react";
import { ChevronRight } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

export function TreeView<T = unknown>({ className, ...props }: TreeProps<T>) {
  return <PrimitiveTree className={cn("${c.tree}", className)} {...props} />;
}

export function TreeItem<T = unknown>({
  className,
  children,
  ...props
}: TreeItemProps<T> & { className?: string }) {
  return (
    <PrimitiveTreeItem asChild {...props}>
      <div className={cn("${c.treeItem}", className)}>{children}</div>
    </PrimitiveTreeItem>
  );
}

export function TreeItemToggle({
  asChild: _asChild,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveTreeItemToggle> & { className?: string }) {
  return (
    <PrimitiveTreeItemToggle {...props} asChild>
      <button type="button" aria-label="Toggle item" className={cn("${c.treeToggle}", className)}>
        {children ?? <ChevronRight className="${c.iconChevron}" aria-hidden="true" />}
      </button>
    </PrimitiveTreeItemToggle>
  );
}

export function TreeItemLabel({
  asChild: _asChild,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveTreeItemLabel> & { className?: string }) {
  return (
    <PrimitiveTreeItemLabel {...props} asChild>
      <span className={cn("${c.treeLabel}", className)}>{children}</span>
    </PrimitiveTreeItemLabel>
  );
}

export function TreeEmpty({
  asChild: _asChild,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveTreeEmpty> & { className?: string }) {
  return (
    <PrimitiveTreeEmpty {...props} asChild>
      <div className={cn("${c.treeEmpty}", className)}>{children}</div>
    </PrimitiveTreeEmpty>
  );
}

export { TreeItems, useTree };
`,

    "progress-bar.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  ProgressBar as PrimitiveProgressBar,
  ProgressBarIndicator as PrimitiveProgressBarIndicator,
  type ProgressBarIndicatorProps,
  ProgressBarLabel,
  type ProgressBarProps,
  ProgressBarTrack as PrimitiveProgressBarTrack,
  type ProgressBarTrackProps,
  ProgressBarValueText,
  useProgressBar,
} from "@zealakit/progress-react";

export function ProgressBar({ className, ...props }: ProgressBarProps) {
  return <PrimitiveProgressBar className={cn("${c.progressBar}", className)} {...props} />;
}

export function ProgressBarTrack({ className, ...props }: ProgressBarTrackProps) {
  return <PrimitiveProgressBarTrack className={cn("${c.progressBarTrack}", className)} {...props} />;
}

export function ProgressBarIndicator({ className, ...props }: ProgressBarIndicatorProps) {
  return (
    <PrimitiveProgressBarIndicator
      className={cn("${c.progressBarIndicator}", className)}
      {...props}
    />
  );
}

export { ProgressBarLabel, ProgressBarValueText, useProgressBar };
`,

    "progress-circle.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  ProgressCircle as PrimitiveProgressCircle,
  ProgressCircleIndicator as PrimitiveProgressCircleIndicator,
  type ProgressCircleIndicatorProps,
  ProgressCircleLabel as PrimitiveProgressCircleLabel,
  type ProgressCircleLabelProps,
  type ProgressCircleProps,
  ProgressCircleRing,
  ProgressCircleTrack as PrimitiveProgressCircleTrack,
  type ProgressCircleTrackProps,
  ProgressCircleValueText,
  useProgressCircle,
} from "@zealakit/progress-react";

export function ProgressCircle({ className, ...props }: ProgressCircleProps) {
  return <PrimitiveProgressCircle className={cn("${c.progressCircle}", className)} {...props} />;
}

export function ProgressCircleTrack({ className, ...props }: ProgressCircleTrackProps) {
  return (
    <PrimitiveProgressCircleTrack className={cn("${c.progressCircleTrack}", className)} {...props} />
  );
}

export function ProgressCircleIndicator({ className, ...props }: ProgressCircleIndicatorProps) {
  return (
    <PrimitiveProgressCircleIndicator
      className={cn("${c.progressCircleIndicator}", className)}
      {...props}
    />
  );
}

export function ProgressCircleLabel({ className, ...props }: ProgressCircleLabelProps) {
  return (
    <PrimitiveProgressCircleLabel className={cn("${c.progressCircleLabel}", className)} {...props} />
  );
}

export { ProgressCircleRing, ProgressCircleValueText, useProgressCircle };
`,

    "stepper.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import {
  Stepper as PrimitiveStepper,
  StepperContent as PrimitiveStepperContent,
  type StepperContentProps,
  StepperDescription,
  StepperIndicator as PrimitiveStepperIndicator,
  type StepperIndicatorProps,
  StepperList as PrimitiveStepperList,
  type StepperListProps,
  StepperNextTrigger,
  StepperPrevTrigger,
  type StepperProps,
  StepperResetTrigger,
  StepperSeparator,
  StepperStep as PrimitiveStepperStep,
  type StepperStepProps,
  StepperTitle as PrimitiveStepperTitle,
  type StepperTitleProps,
  StepperTrigger as PrimitiveStepperTrigger,
  type StepperTriggerProps,
  useStepper,
} from "@zealakit/progress-react";

export function Stepper({ className, ...props }: StepperProps) {
  return <PrimitiveStepper className={cn("${c.stepper}", className)} {...props} />;
}

export function StepperList({ className, ...props }: StepperListProps) {
  return <PrimitiveStepperList className={cn("${c.stepperList}", className)} {...props} />;
}

export function StepperStep({ className, ...props }: StepperStepProps) {
  return <PrimitiveStepperStep className={cn("${c.stepperStep}", className)} {...props} />;
}

export function StepperTrigger({ className, ...props }: StepperTriggerProps) {
  return <PrimitiveStepperTrigger className={cn("${c.stepperTrigger}", className)} {...props} />;
}

export function StepperIndicator({ className, ...props }: StepperIndicatorProps) {
  return <PrimitiveStepperIndicator className={cn("${c.stepperIndicator}", className)} {...props} />;
}

export function StepperTitle({ className, ...props }: StepperTitleProps) {
  return <PrimitiveStepperTitle className={cn("${c.stepperTitle}", className)} {...props} />;
}

export function StepperContent({ className, ...props }: StepperContentProps) {
  return <PrimitiveStepperContent className={cn("${c.stepperContent}", className)} {...props} />;
}

export {
  StepperDescription,
  StepperNextTrigger,
  StepperPrevTrigger,
  StepperResetTrigger,
  StepperSeparator,
  useStepper,
};
`,
  };
}
