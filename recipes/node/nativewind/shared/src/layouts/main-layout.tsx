import { cssInterop } from "nativewind";
import { type ReactNode } from "react";
import { type StyleProp, View, type ViewStyle } from "react-native";
import { type Edges, SafeAreaView } from "react-native-safe-area-context";

import { cn } from "@/utils";

cssInterop(SafeAreaView, { className: "style" });

type MainLayoutProps = {
  children: ReactNode;
  className?: string;
  edges?: Edges;
  style?: StyleProp<ViewStyle>;
};

export function MainLayout({ children, className, edges, style }: MainLayoutProps) {
  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-slate-950" edges={edges}>
      <View className={cn("flex-1 p-6", className)} style={style}>
        {children}
      </View>
    </SafeAreaView>
  );
}
