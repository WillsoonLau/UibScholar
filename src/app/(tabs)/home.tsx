import { BannerCarousel } from "@/src/components/BannerCarousel";
import { BellButton } from "@/src/components/BellButton";
import { CardGrid } from "@/src/components/CardGrid";
import { JournalCard } from "@/src/components/JournalCard";
import { ResearchCard } from "@/src/components/ResearchCard";
import { Shortcuts } from "@/src/components/Shortcuts";
import { useT } from "@/src/context/language";
import { useResponsive } from "@/src/hooks/use-responsive";
import { useSaved } from "@/src/context/saved";
import { Journal } from "@/src/data/journals";
import { researches } from "@/src/data/research";
import { fetchJournals } from "@/src/lib/journals";
import { useRouter } from "expo-router";
import { ChevronRight, Search } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll: () => void }) {
  const { t } = useT();
  return (
    <View className="mb-3 mt-8 flex-row items-center justify-between">
      <Text className="font-poppins-bold text-lg text-primary">{title}</Text>
      <Pressable onPress={onSeeAll} className="flex-row items-center" hitSlop={8}>
        <Text className="font-poppins text-xs text-primary">{t("Lihat Semua")}</Text>
        <ChevronRight size={17} color="#203F6E" />
      </Pressable>
    </View>
  );
}

export default function Home() {
  const router = useRouter();
  const { t } = useT();
  const { saved, toggleSave } = useSaved();
  const { gridItemWidth } = useResponsive();
  // HP: gutter 27px sesuai Figma. Tablet (grid): 20px agar hitungan kolom CardGrid tetap pas.
  const gutter = gridItemWidth ? 20 : 27;

  const latest = researches.slice(0, 3);
  const recommended = researches.slice(3, 6);

  // Jurnal dengan publikasi terbanyak di aplikasi tampil lebih dulu.
  const [journals, setJournals] = useState<Journal[]>([]);
  useEffect(() => {
    let active = true;
    fetchJournals().then(({ data }) => active && setJournals(data));
    return () => {
      active = false;
    };
  }, []);
  const featuredJournals = [...journals]
    .sort(
      (a, b) =>
        researches.filter((r) => r.journal === b.name).length -
        researches.filter((r) => r.journal === a.name).length,
    )
    .slice(0, 3);

  const renderCard = (id: string) => {
    const item = researches.find((r) => r.id === id)!;
    return (
      <ResearchCard
        key={item.id}
        item={item}
        saved={saved.includes(item.id)}
        onToggleSave={() => toggleSave(item.id)}
        onPress={() => router.push({ pathname: "/paper/[id]", params: { id: item.id } })}
      />
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      {/* Latar aurora pastel dari Figma */}
      <Image
        source={require("../../../assets/images/home/aurora-bg.png")}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
      />
      {/* Header putih dengan bayangan (Figma: judul 32px, lonceng 40px, pencarian 367x43) */}
      <View
        style={{
          backgroundColor: "#FFFFFF",
          borderBottomLeftRadius: 3,
          borderBottomRightRadius: 3,
          paddingHorizontal: 18,
          paddingTop: 6,
          paddingBottom: 11,
          shadowColor: "#000",
          shadowOpacity: 0.25,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 0 },
          elevation: 8,
          zIndex: 1,
        }}
      >
        <View className="flex-row items-center justify-between px-[5px]">
          <Text
            style={{ letterSpacing: -0.64, lineHeight: 42 }}
            className="font-poppins-bold text-[32px] text-primary"
          >
            UIBScholar
          </Text>
          <BellButton />
        </View>

        <Pressable
          onPress={() => router.push("/explore")}
          style={{ height: 43, borderColor: "#B9BCC4" }}
          className="mt-3 flex-row items-center gap-[14px] rounded-full border bg-white px-[17px]"
        >
          <Search size={19} color="#1B2F79" />
          <Text className="font-poppins-medium text-[13px] text-[#898A8D]">
            {t("Cari penelitian, dosen, atau topik...")}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 128, paddingTop: 20 }}
        showsVerticalScrollIndicator={false}
      >
        <BannerCarousel />
        <Shortcuts />

        <SectionHeader title={t("Penelitian Terkini")} onSeeAll={() => router.push("/explore")} />
        <CardGrid>{latest.map((r) => renderCard(r.id))}</CardGrid>

        <SectionHeader title={t("Rekomendasi Untukmu")} onSeeAll={() => router.push("/explore")} />
        <CardGrid>{recommended.map((r) => renderCard(r.id))}</CardGrid>

        <SectionHeader title={t("Jurnal Publikasi")} onSeeAll={() => router.push("/jurnal" as never)} />
        <CardGrid>
          {featuredJournals.map((j) => (
            <JournalCard
              key={j.id}
              journal={j}
              onPress={() => router.push({ pathname: "/jurnal/[id]", params: { id: j.id } } as never)}
            />
          ))}
        </CardGrid>
      </ScrollView>
    </SafeAreaView>
  );
}
