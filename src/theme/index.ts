import { MD3DarkTheme, MD3LightTheme, configureFonts } from "react-native-paper";

const fontConfig = configureFonts({
  config: {
    displayLarge: { fontFamily: "SpaceMono" },
    displayMedium: { fontFamily: "SpaceMono" },
    displaySmall: { fontFamily: "SpaceMono" },
    headlineLarge: { fontFamily: "SpaceMono" },
    headlineMedium: { fontFamily: "SpaceMono" },
    headlineSmall: { fontFamily: "SpaceMono" },
    titleLarge: { fontFamily: "SpaceMono" },
  },
});

export const lightTheme = {
  ...MD3LightTheme,
  fonts: fontConfig,
  colors: {
    ...MD3LightTheme.colors,
    primary: "#146c74",
    onPrimary: "#f5fbfb",
    primaryContainer: "#d1ece8",
    secondary: "#9a3412",
    onSecondary: "#fff7f2",
    secondaryContainer: "#f5dfd2",
    tertiary: "#365314",
    onTertiary: "#f7fff2",
    tertiaryContainer: "#dfebcf",
    background: "#f3efe7",
    surface: "#fffaf2",
    surfaceVariant: "#efe4d6",
    onSurface: "#1d2731",
    onSurfaceVariant: "#5f6872",
    outline: "#d2c3b1",
    error: "#dc2626",
  },
};

export const darkTheme = {
  ...MD3DarkTheme,
  fonts: fontConfig,
  colors: {
    ...MD3DarkTheme.colors,
    primary: "#7ad6d0",
    onPrimary: "#082628",
    primaryContainer: "#13383b",
    secondary: "#f0a37a",
    onSecondary: "#33160d",
    secondaryContainer: "#4e2615",
    tertiary: "#b9d78b",
    onTertiary: "#1c2d0d",
    tertiaryContainer: "#2d4320",
    background: "#0f1216",
    surface: "#171b20",
    surfaceVariant: "#222831",
    onSurface: "#f4efe8",
    onSurfaceVariant: "#b5bdc8",
    outline: "#39424d",
    error: "#f87171",
  },
};
