import { ArticleFilterFields } from "@/src/components/ArticleFilterFields";
import { BellButton } from "@/src/components/BellButton";
import { ResearchCard } from "@/src/components/ResearchCard";
import { SelectionExportBar } from "@/src/components/SelectionExportBar";
import { FilterSheet } from "@/src/components/ui/FilterSheet";
import { useFilters } from "@/src/context/filters";
import { useT } from "@/src/context/language";
import { useSaved } from "@/src/context/saved";
import { researches } from "@/src/data/research";
import { useResponsive } from "@/src/hooks/use-responsive";
import { ExportFormat, exportResearches } from "@/src/lib/export";
import { countActiveFilters, emptyFilters, searchResearches } from "@/src/lib/search";
import { Filters } from "@/src/types/research";
import { useRouter } from "expo-router";
import { Search, SlidersHorizontal } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Alert, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Explore() {
  const router = useRouter();
  const { t } = useT();
  const { filters, setFilters } = useFilters();
  const { saved, toggleSave } = useSaved();
  const { columns, gridItemWidth, gridGap } = useResponsive();
  const [query, setQuery] = useState("");
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showFilter, setShowFilter] = useState(false);
  const [draftFilters, setDraftFilters] = useState<Filters>(filters);

  const patchDraft = (p: Partial<Filters>) => setDraftFilters((d) => ({ ...d, ...p }));

  const results = useMemo(() => searchResearches(query, filters), [query, filters]);
  const activeCount = countActiveFilters(filters);

  const allSelected = results.length > 0 && results.every((r) => selectedIds.includes(r.id));

  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleToggleSelectAll = () => {
    if (allSelected) {
      const visibleIds = new Set(results.map((r) => r.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...results.map((r) => r.id)]);
      setSelectedIds([...merged]);
    }
  };

  const handleCancelSelect = () => {
    setSelecting(false);
    setSelectedIds([]);
  };

  const handleExport = (format: ExportFormat) => {
    if (selectedIds.length === 0) {
      setSelecting(true);
      Alert.alert(t("Ekspor"), t("Pilih minimal 1 penelitian terlebih dahulu."));
      return;
    }
    const items = researches.filter((r) => selectedIds.includes(r.id));
    exportResearches(items, format, t);
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      {/* Latar aurora pastel dari Figma */}
      <Image
        source={require("../../../assets/images/home/aurora-bg.png")}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
      />

      {/* Header putih + bayangan: judul 24px, pencarian 43px, tombol filter 43x43 */}
      <View
        style={{
          backgroundColor: "#FFFFFF",
          borderBottomLeftRadius: 3,
          borderBottomRightRadius: 3,
          paddingHorizontal: 18,
          paddingTop: 6,
          paddingBottom: 12,
          shadowColor: "#000",
          shadowOpacity: 0.25,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 0 },
          elevation: 8,
          zIndex: 1,
        }}
      >
        <View className="flex-row items-center justify-between px-[5px]">
          <Text style={{ letterSpacing: -0.48, lineHeight: 31 }} className="font-poppins-bold text-[24px] text-primary">
            {t("Cari Penelitian")}
          </Text>
          <BellButton />
        </View>

        <View className="mt-[10px] flex-row items-center gap-[7px]">
          <View
            style={{ height: 43, borderColor: "#B9BCC4" }}
            className="flex-1 flex-row items-center gap-[12px] rounded-full border bg-white px-[14px]"
          >
            <Search size={18} color="#1B2F79" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t("Cari penelitian, dosen, atau topik...")}
              placeholderTextColor="#898A8D"
              className="flex-1 font-poppins-medium text-[13px] text-primary"
              returnKeyType="search"
            />
          </View>
          <Pressable
            onPress={() => {
              setDraftFilters(filters);
              setShowFilter(true);
            }}
            style={{ height: 43, width: 43, borderRadius: 16, borderColor: "#B9BCC4" }}
            className="items-center justify-center border bg-white active:opacity-80"
          >
            <SlidersHorizontal size={20} color="#1B2F79" />
            {activeCount > 0 && (
              <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1">
                <Text className="font-poppins-bold text-[10px] text-primary">{activeCount}</Text>
              </View>
            )}
          </Pressable>
        </View>

        <View className="mt-3 h-px bg-[#E3E5EC]" />

        <SelectionExportBar
          totalLabel={t("{n} Hasil Ditemukan", { n: results.length })}
          itemCount={results.length}
          selecting={selecting}
          selectedCount={selectedIds.length}
          allSelected={allSelected}
          onStartSelect={() => setSelecting(true)}
          onCancelSelect={handleCancelSelect}
          onToggleSelectAll={handleToggleSelectAll}
          onExport={handleExport}
        />
      </View>

      <FlatList
        key={columns}
        data={results}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: gridGap } : undefined}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={gridItemWidth ? { width: gridItemWidth } : undefined}>
            <ResearchCard
              item={item}
              saved={saved.includes(item.id)}
              onToggleSave={() => toggleSave(item.id)}
              selectable={selecting}
              selected={selectedIds.includes(item.id)}
              onToggleSelect={() => toggleSelect(item.id)}
              onLongPress={() => {
                if (!selecting) setSelecting(true);
                if (!selectedIds.includes(item.id)) toggleSelect(item.id);
              }}
              onPress={() => router.push({ pathname: "/paper/[id]", params: { id: item.id } })}
            />
          </View>
        )}
        contentContainerClassName="gap-[18px] px-[27px] pb-32 pt-5"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <Text className="mt-10 text-center font-poppins text-sm text-muted">
            {t("Tidak ada penelitian yang cocok.")}
          </Text>
        }
      />

      <FilterSheet
        visible={showFilter}
        title="Filter Artikel"
        onClose={() => setShowFilter(false)}
        onReset={() => setDraftFilters(emptyFilters)}
        onApply={() => {
          setFilters(draftFilters);
          setShowFilter(false);
        }}
      >
        <ArticleFilterFields draft={draftFilters} onPatch={patchDraft} />
      </FilterSheet>
    </SafeAreaView>
  );
}
