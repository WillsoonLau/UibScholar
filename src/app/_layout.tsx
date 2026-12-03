
import { AuthProvider, useAuth } from "@/src/context/auth";
import { FilterProvider } from "@/src/context/filters";
import { LanguageProvider } from "@/src/context/language";
import { SavedProvider } from "@/src/context/saved";
import { frameMaxWidth } from "@/src/hooks/use-responsive";
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from "@expo-google-fonts/poppins";
import { Stack, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import "../global.css";

SplashScreen.preventAutoHideAsync();

export function SuspenseFallback() {
  return null;
}

function ProtectedAppStack() {
  const { user, loading } = useAuth();

  const canAccessApp =
    !loading &&
    !!user &&
    !user.isAdmin &&
    user.approvalStatus === "approved" &&
    user.emailVerified === true;

  const canAccessAdmin = !loading && !!user?.isAdmin;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "#EAF3FB" },
      }}
    >
      {/* Halaman publik tetap dapat diakses untuk autentikasi. */}
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(onboarding)" />
      <Stack.Screen name="approval" />
      <Stack.Screen name="verify-email" />
      <Stack.Screen name="auth/callback" />
      <Stack.Screen name="auth/reset-password" />
      <Stack.Screen name="admin/login" />
      <Stack.Screen name="terms" />

      {/* Halaman khusus admin. */}
      <Stack.Protected guard={canAccessAdmin}>
        <Stack.Screen name="admin/index" />
      </Stack.Protected>

      {/* Semua halaman privat membutuhkan approval admin. */}
      <Stack.Protected guard={canAccessApp}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="compare" />
        <Stack.Screen name="edit-profile" />
        <Stack.Screen
          name="filter"
          options={{ presentation: "modal" }}
        />
        <Stack.Screen
          name="filter-jurnal"
          options={{ presentation: "modal" }}
        />
        <Stack.Screen name="jurnal/[id]" />
        <Stack.Screen name="paper/[id]" />
        <Stack.Screen name="peneliti/index" />
        <Stack.Screen name="peneliti/[name]" />
        <Stack.Screen name="program-studi" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="submit" />
        <Stack.Screen name="notifications/index" />
        <Stack.Screen name="notifications/[id]" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const pathname = usePathname();

  useEffect(() => {
    console.log("CURRENT MOBILE ROUTE:", pathname);
  }, [pathname]);

  const [loaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <LanguageProvider>
      <AuthProvider>
        <SavedProvider>
          <FilterProvider>
            <StatusBar style="dark" />

            {/* Layout asli UIBScholar tetap dipertahankan. */}
            <View
              style={{
                flex: 1,
                alignItems: "center",
                backgroundColor: "#D9E6F2",
              }}
            >
              <View
                style={{
                  flex: 1,
                  width: "100%",
                  maxWidth: frameMaxWidth(pathname),
                }}
              >
                <ProtectedAppStack />
              </View>
            </View>
          </FilterProvider>
        </SavedProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
