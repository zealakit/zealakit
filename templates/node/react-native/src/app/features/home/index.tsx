import { useTranslation } from "@/hooks/use-i18n";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "@/components";
import { CONSTANTS } from "@/lib/constants";
import { colors, radius, spacing, typography } from "@/theme";

export function HomeScreen() {
  const { t, i18n } = useTranslation();

  const toggleLocale = () => {
    const next =
      i18n.language === CONSTANTS.LOCALES.SUPPORTED[0]
        ? CONSTANTS.LOCALES.SUPPORTED[1]
        : CONSTANTS.LOCALES.SUPPORTED[0];
    void i18n.changeLanguage(next);
  };

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{t("common:APP_TITLE")}</Text>
        <Text style={styles.subtitle}>{t("common:WELCOME")}</Text>
        <Text style={styles.caption}>{t("message:READY")}</Text>
        <Pressable onPress={toggleLocale} style={styles.button}>
          <Text style={styles.buttonLabel}>
            {t("action:SWITCH_LANGUAGE")} ({i18n.language.toUpperCase()})
          </Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    color: colors.text,
    fontSize: typography.titleSize,
    fontWeight: "700",
  },
  subtitle: {
    color: colors.muted,
    fontSize: typography.subtitleSize,
  },
  caption: {
    color: colors.muted,
    fontSize: typography.bodySize,
  },
  button: {
    marginTop: spacing.sm,
    alignSelf: "flex-start",
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  buttonLabel: {
    color: colors.primaryForeground,
    fontSize: typography.labelSize,
    fontWeight: "600",
  },
});
