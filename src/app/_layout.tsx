import { AppProvider } from "@/context/AppContext";
import {
  Redirect,
  RelativePathString,
  SplashScreen,
  Stack,
  useRouter,
  useSegments,
} from "expo-router";
import { ActivityIndicator, StatusBar, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ClerkLoaded, ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { useEffect } from "react";
import { Colors } from "@/assets/constants/Colors";

SplashScreen.preventAutoHideAsync();

function AuthGuard() {
  const { isSignedIn, isLoaded } = useAuth();
  // { isSignedIn: true };

  const segments = useSegments();
  const router = useRouter();
  useEffect(() => {
    if (!isLoaded) return;
    SplashScreen.hideAsync();
    const inAuth = segments[0] === "(auth)";
    if (!isSignedIn && !inAuth) router.replace("/(auth)");
    // return <Redirect href={"/(auth)" as RelativePathString} />;
    else if (isSignedIn && inAuth)
      // return <Redirect href={"/(tabs)" as RelativePathString} />;
      router.replace("/(tabs)");
  }, [isSignedIn, isLoaded, segments]);
  if (!isLoaded) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: Colors.surface,
        }}
      >
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }
}

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

if (!publishableKey) {
  throw new Error("Add your Clerk Publishable Key to the .env file");
}

export default function RootLayout() {
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <ClerkLoaded>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <AppProvider>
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
          </AppProvider>
        </GestureHandlerRootView>
      </ClerkLoaded>
    </ClerkProvider>
  );
}
