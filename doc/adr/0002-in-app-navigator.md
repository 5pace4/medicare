# ADR-0002: Own minimal navigator instead of Expo Router

Status: accepted · Date: 2026-11-28

## Context

The app has 3-4 screens, is offline-only, and has a hard budget of a 10 MB release APK and no unused libraries. Expo Router pulls in `react-native-screens`, `react-native-safe-area-context`, `expo-linking`, `expo-constants` and optional gesture/animation libraries. Two of them (screens, safe-area-context) have C++ codegen whose object paths exceed the Windows 260-character limit in this project folder, which blocked the Android build.

## Decision

- Replace Expo Router with `src/navigation`: a pure stack reducer (`stack.ts`, unit tested), a route map (`routes.ts`), a screen registry (`screens.tsx`), a provider with Android back handling (`navigation.tsx`) and a `Navigator` that keeps lower stack screens mounted but hidden so they keep state and animates enter/exit with slide + fade.
- Replace `react-native-safe-area-context` with a ~30-line Kotlin Expo module (`modules/window-insets`) and a `useInsets()` hook.
- Use React Native core `StatusBar`; drop `expo-status-bar`.

## Consequences

- Smaller APK, fewer native modules, no C++ codegen from navigation libraries.
- No deep links or URL routes. A notification tap will open the app on the main screen; opening a specific dose later means adding a route and param, not a URL.
- Screen transitions (slide + fade) are our own, built on core `Animated`; no shared-element or gesture-driven swipe-back transitions.
- We own about 150 lines of navigation code and 30 lines of Kotlin. If navigation needs grow (many screens, nested stacks, shared-element transitions), revisit adopting React Navigation.
