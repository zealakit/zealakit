import type { ComponentProps } from "react";
import { Text as RNText, View } from "react-native";
import { cn } from "@/utils";
import { TextClassContext } from "./text";

export type CardProps = ComponentProps<typeof View>;

export function Card({ className, ...props }: CardProps) {
  return (
    <View
      className={cn(
        "rounded-lg border border-border bg-card shadow-sm shadow-foreground/10",
        className,
      )}
      {...props}
    />
  );
}

export type CardHeaderProps = ComponentProps<typeof View>;

export function CardHeader({ className, ...props }: CardHeaderProps) {
  return <View className={cn("flex flex-col space-y-1.5 p-6", className)} {...props} />;
}

export type CardTitleProps = ComponentProps<typeof RNText>;

export function CardTitle({ className, ...props }: CardTitleProps) {
  return (
    <RNText
      role="heading"
      aria-level={3}
      className={cn(
        "text-2xl text-card-foreground font-semibold leading-none tracking-tight",
        className,
      )}
      {...props}
    />
  );
}

export type CardDescriptionProps = ComponentProps<typeof RNText>;

export function CardDescription({ className, ...props }: CardDescriptionProps) {
  return <RNText className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

export type CardContentProps = ComponentProps<typeof View>;

export function CardContent({ className, ...props }: CardContentProps) {
  return (
    <TextClassContext.Provider value="text-card-foreground">
      <View className={cn("p-6 pt-0", className)} {...props} />
    </TextClassContext.Provider>
  );
}

export type CardFooterProps = ComponentProps<typeof View>;

export function CardFooter({ className, ...props }: CardFooterProps) {
  return <View className={cn("flex flex-row items-center p-6 pt-0", className)} {...props} />;
}
