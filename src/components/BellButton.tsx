import { useT } from "@/src/context/language";
import { notifications } from "@/src/data/notifications";
import { useRouter } from "expo-router";
import { Bell } from "lucide-react-native";
import { Pressable, View } from "react-native";

export function BellButton() {
  const router = useRouter();
  const { t } = useT();
  const hasUnread = notifications.some((n) => n.unread);

  // Figma: lingkaran 40x40 (radius 30), border #ECECEC, ikon 24, titik merah #E74C3C.
  return (
    <Pressable
      onPress={() => router.push("/notifications")}
      accessibilityLabel={t("Notifikasi")}
      style={{ height: 40, width: 40, borderRadius: 30, borderColor: "#ECECEC" }}
      className="items-center justify-center border bg-white active:opacity-80"
    >
      <Bell size={22} color="#203F6E" />
      {hasUnread && (
        <View
          style={{ position: "absolute", top: 8, right: 9, height: 8, width: 8, borderRadius: 4, backgroundColor: "#E74C3C" }}
        />
      )}
    </Pressable>
  );
}
