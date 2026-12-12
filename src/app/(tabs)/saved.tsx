import { ResearchCard } from "@/src/components/ResearchCard";
import { SelectionExportBar } from "@/src/components/SelectionExportBar";
import { useT } from "@/src/context/language";
import { useSaved } from "@/src/context/saved";
import { researches } from "@/src/data/research";
import { useResponsive } from "@/src/hooks/use-responsive";
import { ExportFormat, exportResearches } from "@/src/lib/export";
import { useRouter } from "expo-router";
import { Bookmark } from "lucide-react-native";
import { useState } from "react";
import { Alert, FlatList, Image, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Saved() {
  const router = useRouter();
  const { t } = useT();
  const { saved, toggleSave } = useSaved();
  const { columns, gridItemWidth, gridGap } = useResponsive();
  const items = researches.filter((r) => saved.includes(r.id));

  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const visibleSelectedIds = selectedIds.filter((id) => items.some((r) => r.id === id));
  const allSelected = items.length > 0 && items.every((r) => visibleSelectedIds.includes(r.id));

  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleToggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((r) => r.id));
    }
  };

  const handleCancelSelect = () => {
    setSelecting(false);
    setSelectedIds([]);
  };

  const handleExport = (format: ExportFormat) => {
    if (visibleSelectedIds.length === 0) {
      setSelecting(true);
      Alert.alert(t("Ekspor"), t("Pilih minimal 1 penelitian terlebih dahulu."));
      return;
    }
    const selectedItems = items.filter((r) => visibleSelectedIds.includes(r.id));
    exportResearches(selectedItems, format, t);
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      {/* Latar aurora pastel dari Figma */}
      <Image
        source={require("../../../assets/images/home/aurora-bg.png")}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
      />

      {/* Header putih + bayangan: judul 24px, jumlah tersimpan, tombol Pilih / Export */}
      <View
        style={{
          backgroundColor: "#FFFFFF",
          borderBottomLeftRadius: 3,
          borderBottomRightRadius: 3,
          paddingHorizontal: 18,
          paddingTop: 10,
          paddingBottom: 14,
          shadowColor: "#000",
          shadowOpacity: 0.25,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 0 },
          elevation: 8,
          zIndex: 1,
        }}
      >
        <Text
          style={{ letterSpacing: -0.48, lineHeight: 31 }}
          className="px-[5px] pb-1 font-poppins-bold text-[24px] text-primary"
        >
          {t("Tersimpan")}
        </Text>
        <SelectionExportBar
          totalLabel={t("{n} Penelitian Tersimpan", { n: items.length })}
          itemCount={items.length}
          selecting={selecting}
          selectedCount={visibleSelectedIds.length}
          allSelected={allSelected}
          onStartSelect={() => setSelecting(true)}
          onCancelSelect={handleCancelSelect}
          onToggleSelectAll={handleToggleSelectAll}
          onExport={handleExport}
        />
      </View>

      <FlatList
        key={columns}
        data={items}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: gridGap } : undefined}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={gridItemWidth ? { width: gridItemWidth } : undefined}>
            <ResearchCard
              item={item}
              saved
              onToggleSave={() => toggleSave(item.id)}
              selectable={selecting}
              selected={visibleSelectedIds.includes(item.id)}
              onToggleSelect={() => toggleSelect(item.id)}
              onLongPress={() => {
                if (!selecting) setSelecting(true);
                if (!visibleSelectedIds.includes(item.id)) toggleSelect(item.id);
              }}
              onPress={() => router.push({ pathname: "/paper/[id]", params: { id: item.id } })}
            />
          </View>
        )}
        contentContainerClassName="gap-[18px] px-[27px] pb-32 pt-5"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View className="mt-20 items-center px-10">
            <Bookmark size={40} color="#9AA3B2" />
            <Text className="mt-3 text-center font-poppins text-sm text-muted">
              {t("Belum ada penelitian tersimpan. Ketuk ikon bookmark pada penelitian untuk menyimpannya.")}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
