
import { useAuth } from "@/src/context/auth";
import { useT } from "@/src/context/language";
import { Redirect, Tabs } from "expo-router";
import {
  BookOpen,
  House,
  Newspaper,
  Search,
  User,
} from "lucide-react-native";
import { useResponsive } from "@/src/hooks/use-responsive";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActivityIndicator, View } from "react-native";

export default function TabsLayout() {
  const { user, loading } = useAuth();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const { contentWidth } = useResponsive();

  // Di tablet, tab bar tetap ringkas dan di tengah.
  const sideMargin = Math.max(
    12,
    (contentWidth - 600) / 2
  );

  // Tunggu hingga sesi dan profil selesai dimuat.
  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#EAF3FB",
        }}
      >
        <ActivityIndicator color="#1F3F6E" />
      </View>
    );
  }

  // Belum login, kembali ke halaman Login.
  if (!user) {
    return <Redirect href="/login" />;
  }

  // Admin diarahkan ke dashboard admin.
  if (user.isAdmin) {
    return <Redirect href="/admin" />;
  }

  // Semua role wajib mendapatkan persetujuan admin.
  // Role Umum tidak lagi memiliki akses otomatis.
  if (user.approvalStatus !== "approved") {
    return <Redirect href="/approval" />;
  }

  // Bottom navigation asli tetap dipertahankan.
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: "bottom",
        tabBarLabelPosition: "below-icon",
        tabBarAllowFontScaling: false,
        tabBarActiveTintColor: "#1F3F6E",
        tabBarInactiveTintColor: "#7A8494",
        tabBarLabelStyle: {
          fontFamily: "Poppins_500Medium",
          fontSize: 10,
        },
        tabBarItemStyle: {
          paddingHorizontal: 2,
        },
        tabBarStyle: {
          position: "absolute",
          left: sideMargin,
          right: sideMargin,
          bottom: Math.max(insets.bottom, 12),
          height: 68,
          paddingTop: 6,
          paddingBottom: 6,
          paddingHorizontal: 6,
          borderRadius: 24,
          borderTopWidth: 0,
          backgroundColor: "#fff",
          elevation: 8,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t("Beranda"),
          tabBarIcon: ({ color }) => (
            <House color={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="explore"
        options={{
          title: t("Jelajahi"),
          tabBarIcon: ({ color }) => (
            <Search color={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="jurnal"
        options={{
          title: t("Jurnal"),
          tabBarIcon: ({ color }) => (
            <Newspaper color={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="saved"
        options={{
          title: t("Tersimpan"),
          tabBarIcon: ({ color }) => (
            <BookOpen color={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: t("Profil"),
          tabBarIcon: ({ color }) => (
            <User color={color} size={22} />
          ),
        }}
      />
    </Tabs>
  );
}
