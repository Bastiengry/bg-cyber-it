import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { ProgressProvider } from '@/store/progress';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <ProgressProvider>
      <KeyboardProvider>
      <ThemeProvider
        value={
          isDark
            ? { ...DarkTheme, colors: { ...DarkTheme.colors, primary: '#7ee787' } }
            : DefaultTheme
        }>
        <AnimatedSplashOverlay />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="cours/[id]" options={{ title: 'Cours' }} />
          <Stack.Screen name="exercice/[id]" options={{ title: 'Exercice' }} />
        </Stack>
      </ThemeProvider>
      </KeyboardProvider>
    </ProgressProvider>
  );
}
