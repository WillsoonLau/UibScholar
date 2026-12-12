import { useT } from "@/src/context/language";
import { useRouter } from "expo-router";
import { BookOpen, FileText, GraduationCap, UserSearch } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

export function Shortcuts() {
  const router = useRouter();
  const { t } = useT();

  const items = [
    { label: "Semua Penelitian", Icon: FileText, onPress: () => router.push("/explore") },
    { label: "Peneliti", Icon: UserSearch, onPress: () => router.push("/peneliti") },
    { label: "Program Studi", Icon: GraduationCap, onPress: () => router.push("/program-studi") },
    { label: "Daftar Jurnal", Icon: BookOpen, onPress: () => router.push("/jurnal" as never) },
  ];

  return (
    <View>
      <Text className="mb-3 mt-[26px] font-poppins-bold text-lg text-heading">{t("Pintasan")}</Text>
      <View className="flex-row justify-between">
        {items.map(({ label, Icon, onPress }) => (
          <Pressable key={label} onPress={onPress} className="w-[78px] items-center active:opacity-80">
            {/* Figma: kotak 64x61, radius ±20, border tipis, ikon di tengah */}
            <View
              style={{ height: 61, width: 64, borderRadius: 20, borderColor: "#D9DCE8" }}
              className="items-center justify-center border bg-white"
            >
              <Icon size={26} color="#203F6E" />
            </View>
            <Text className="mt-[6px] text-center font-poppins text-[10px] leading-[15px] text-heading">
              {t(label)}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
