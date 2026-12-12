import { Aurora } from "@/src/components/ui/Aurora";
import { ScreenHeader } from "@/src/components/ui/ScreenHeader";
import { useT } from "@/src/context/language";
import { notifications } from "@/src/data/notifications";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Notifications() {
  const router = useRouter();
  const { t } = useT();
  const groups = ["Hari ini", "Kemarin"] as const;

  return (
    <SafeAreaView className="flex-1 bg-white">
      <Aurora />
      <ScreenHeader flat title={t("Notifikasi")} />
      <ScrollView contentContainerClassName="px-5 pb-10">
        {groups.map((g) => {
          const items = notifications.filter((n) => n.group === g);
          if (items.length === 0) return null;
          return (
            <View key={g}>
              <Text className="mb-2 mt-4 font-poppins-bold text-[14px] text-primary">{t(g)}</Text>
              <View className="gap-3">
                {items.map((n) => (
                  <Pressable
                    key={n.id}
                    onPress={() => router.push({ pathname: "/notifications/[id]", params: { id: n.id } })}
                    className="rounded-[18px] border border-[#BFC1C8] bg-white p-[14px] active:opacity-80"
                  >
                    <View className="flex-row items-center gap-2">
                      <Text className="font-poppins-bold text-[12px] text-primary">{t(n.title)}</Text>
                      {n.unread && <View className="h-2 w-2 rounded-full bg-red-500" />}
                    </View>
                    <Text className="mt-1 font-poppins text-[10px] leading-[15px] text-primary">{t(n.body)}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
