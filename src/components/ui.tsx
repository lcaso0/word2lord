import { useRouter } from "expo-router";
import { PropsWithChildren } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Card, Chip, Text, useTheme } from "react-native-paper";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export function AppScreen({ children, padded = true }: PropsWithChildren<{ padded?: boolean }>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top", "bottom"]}>
      <ScrollView
        style={{ flex: 1, backgroundColor: theme.colors.background }}
        contentContainerStyle={[
          styles.screen,
          padded && styles.screenPad,
          { paddingTop: (padded ? 8 : 0) + insets.top * 0.15, paddingBottom: 24 + insets.bottom },
        ]}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  backHref,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
}) {
  const router = useRouter();
  const theme = useTheme();

  return (
    <View style={styles.headerWrap}>
      <Button
        mode="text"
        compact
        onPress={() => {
          if (backHref) {
            router.replace(backHref as never);
            return;
          }
          router.back();
        }}
        textColor={theme.colors.primary}
        style={styles.backButton}
      >
        Back
      </Button>
      <View style={styles.headerCopy}>
        <Text variant="headlineSmall">{title}</Text>
        {subtitle ? <Text style={{ color: theme.colors.onSurfaceVariant }}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

export function Hero({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle: string }) {
  const theme = useTheme();
  return (
    <Card style={[styles.hero, { backgroundColor: theme.colors.surface }]}>
      <Card.Content style={styles.heroContent}>
        {eyebrow ? <Text variant="labelLarge" style={{ color: theme.colors.tertiary }}>{eyebrow}</Text> : null}
        <Text variant="headlineMedium">{title}</Text>
        <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>{subtitle}</Text>
      </Card.Content>
    </Card>
  );
}

export function SectionCard({ title, subtitle, children }: PropsWithChildren<{ title: string; subtitle?: string }>) {
  const theme = useTheme();
  return (
    <Card style={[styles.section, { backgroundColor: theme.colors.surface }]}>
      <Card.Content style={styles.sectionContent}>
        <Text variant="titleLarge">{title}</Text>
        {subtitle ? <Text style={{ color: theme.colors.onSurfaceVariant }}>{subtitle}</Text> : null}
        <View style={styles.sectionBody}>{children}</View>
      </Card.Content>
    </Card>
  );
}

export function RouteTile({
  title,
  subtitle,
  action,
  tone = "primary",
}: {
  title: string;
  subtitle: string;
  action: () => void;
  tone?: "primary" | "secondary" | "tertiary";
}) {
  const theme = useTheme();
  const backgroundColor =
    tone === "secondary"
      ? theme.colors.secondaryContainer
      : tone === "tertiary"
        ? theme.colors.tertiaryContainer
        : theme.colors.primaryContainer;
  return (
    <Card style={[styles.tile, { backgroundColor }]} onPress={action}>
      <Card.Content style={styles.tileContent}>
        <Text variant="titleMedium">{title}</Text>
        <Text>{subtitle}</Text>
      </Card.Content>
    </Card>
  );
}

export function StatChip({ label, value }: { label: string; value: string | number }) {
  return <Chip compact style={styles.chip}>{`${label}: ${value}`}</Chip>;
}

export function EmptyState({ title, body, actionLabel, onAction }: { title: string; body: string; actionLabel?: string; onAction?: () => void }) {
  const theme = useTheme();
  return (
    <Card style={[styles.section, { backgroundColor: theme.colors.surfaceVariant }]}>
      <Card.Content style={styles.sectionContent}>
        <Text variant="titleMedium">{title}</Text>
        <Text>{body}</Text>
        {actionLabel && onAction ? <Button mode="contained" onPress={onAction}>{actionLabel}</Button> : null}
      </Card.Content>
    </Card>
  );
}

export function LoadingPane({ text }: { text: string }) {
  return (
    <View style={styles.loadingPane}>
      <Text variant="titleMedium">{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingBottom: 40,
  },
  screenPad: {
    paddingHorizontal: 18,
    paddingTop: 12,
    gap: 16,
  },
  headerWrap: {
    gap: 8,
  },
  backButton: {
    alignSelf: "flex-start",
    marginLeft: -8,
  },
  headerCopy: {
    gap: 4,
  },
  hero: {
    borderRadius: 28,
    elevation: 2,
  },
  heroContent: {
    gap: 8,
  },
  section: {
    borderRadius: 24,
    elevation: 2,
  },
  sectionContent: {
    gap: 10,
  },
  sectionBody: {
    gap: 10,
  },
  tile: {
    borderRadius: 24,
    elevation: 1,
  },
  tileContent: {
    gap: 6,
  },
  chip: {
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  loadingPane: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 300,
  },
});
