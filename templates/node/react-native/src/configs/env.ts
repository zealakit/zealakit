export const env = {
  // Expo inlines static process.env.EXPO_PUBLIC_* dot-access at bundle time.
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? "",
} as const;
