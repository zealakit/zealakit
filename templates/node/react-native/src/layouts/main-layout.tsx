import { type ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { type Edges, SafeAreaView } from "react-native-safe-area-context";

import { colors, spacing } from "@/theme";

type MainLayoutProps = {
  children: ReactNode;
  edges?: Edges;
  style?: StyleProp<ViewStyle>;
};

export function MainLayout({ children, edges, style }: MainLayoutProps) {
  return (
    <SafeAreaView edges={edges} style={styles.safeArea}>
      <View style={[styles.content, style]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
});
