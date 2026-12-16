import * as Slot from "@rn-primitives/slot";
import type { SlottableTextProps } from "@rn-primitives/types";
import { createContext, useContext } from "react";
import { Text as RNText } from "react-native";
import { cn } from "@/utils";

export const TextClassContext = createContext<string | undefined>(undefined);

export type TextProps = SlottableTextProps;

export function Text({ className, asChild = false, ...props }: TextProps) {
  const textClass = useContext(TextClassContext);
  const Component = asChild ? Slot.Text : RNText;
  return (
    <Component
      className={cn("text-base text-foreground web:select-text", textClass, className)}
      {...props}
    />
  );
}
