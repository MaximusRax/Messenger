import { Redirect, RelativePathString, Stack } from "expo-router";
import { StatusBar } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

function AuthGuard() {
  const { isSignedIn } = { isSignedIn: true };

  if (!isSignedIn) return <Redirect href={"/(auth)" as RelativePathString} />;
  return <Redirect href={"/(tabs)" as RelativePathString} />;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthGuard />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="chat/[id]"
          options={{ animation: "slide_from_right" }}
        />
      </Stack>
      <StatusBar barStyle="dark-content" />
    </GestureHandlerRootView>
  );
}
