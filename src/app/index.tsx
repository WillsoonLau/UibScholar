
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Text, View } from "react-native";

const WELCOME_SEEN_KEY = "uibscholar:welcome-seen";

export default function Splash() {
  const router = useRouter();

  useEffect(() => {
    let active = true;

    const timer = setTimeout(() => {
      const openNextPage = async () => {
        try {
          const welcomeSeen = await AsyncStorage.getItem(
            WELCOME_SEEN_KEY
          );

          if (!active) return;

          if (welcomeSeen === "true") {
            router.replace("/login");
            return;
          }

          // Welcome hanya muncul saat pertama kali aplikasi dibuka.
          await AsyncStorage.setItem(
            WELCOME_SEEN_KEY,
            "true"
          );

          if (active) {
            router.replace("/welcome");
          }
        } catch (error) {
          console.error("WELCOME CHECK ERROR:", error);

          if (active) {
            router.replace("/welcome");
          }
        }
      };

      void openNextPage();
    }, 1500);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [router]);

  return (
    <View className="flex-1 items-center justify-center bg-surface">
      <Image
        source={require("@/assets/images/logo_uib.webp")}
        style={{ width: 141, height: 128 }}
        contentFit="contain"
      />
      <Text className="mt-4 font-poppins-bold text-3xl text-primary">
        UIBScholar
      </Text>
    </View>
  );
}
