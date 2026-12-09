---
name: zealakit-progress
description: Use @zealakit/progress and its framework adapter for accessible ProgressBar, ProgressCircle, and Stepper primitives.
---

# Zealakit Progress

## Capabilities & Styling Rules

- Provides headless `ProgressBar` (+ `ProgressBarTrack`, `ProgressBarIndicator`, `ProgressBarLabel`, `ProgressBarValueText`), `ProgressCircle` (+ `ProgressCircleRing`, `ProgressCircleTrack`, `ProgressCircleIndicator`, `ProgressCircleLabel`, `ProgressCircleValueText`), and `Stepper` (+ `StepperList`, `StepperStep`, `StepperTrigger`, `StepperIndicator`, `StepperTitle`, `StepperDescription`, `StepperSeparator`, `StepperContent`, `StepperNextTrigger`, `StepperPrevTrigger`, `StepperResetTrigger`).
- Wrap raw `@zealakit/progress-*` primitives inside `components/ui/` (`progress-bar`, `progress-circle`, `stepper`) rather than importing `@zealakit/progress-*` directly across feature screens.
