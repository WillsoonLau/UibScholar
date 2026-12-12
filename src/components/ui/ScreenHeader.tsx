import { useT } from "@/src/context/language";
import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

type Props = {
  title: string;
  right?: ReactNode;
  /** Override tujuan back. Jika tidak diisi, pakai canGoBack → back() atau dismiss(). */
  backHref?: string;
  /** Sembunyikan tombol back (misal halaman root/tab) */
  hideBack?: boolean;
  /** Tanpa bayangan, untuk dipakai di dalam panel header */
  flat?: boolean;
};

export function ScreenHeader({ title, right, backHref, hideBack, flat }: Props) {
  const router = useRouter();
  const { t } = useT();

  function handleBack() {
    if (backHref) {
      router.replace(backHref as never);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/home" as never);
    }
  }

  return (
    <View
      style={flat ? undefined : { shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 8, zIndex: 1 }}
      className={`${flat ? "" : "bg-white "}flex-row items-center justify-between rounded-b-[3px] px-[18px] pb-3 pt-[6px]`}
    >
      <View className="flex-1 flex-row items-center gap-2">
        {!hideBack && (
          <Pressable onPress={handleBack} hitSlop={10} className="-ml-1 h-10 w-10 items-center justify-center">
            <ChevronLeft size={26} color="#1F3F6E" />
          </Pressable>
        )}
        <Text numberOfLines={1} className="flex-1 font-poppins-bold text-[20px] text-primary">
          {t(title)}
        </Text>
      </View>
      {right}
    </View>
  );
}
