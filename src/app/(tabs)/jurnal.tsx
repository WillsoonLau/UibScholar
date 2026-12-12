import { JournalFilterFields } from "@/src/components/JournalFilterFields";
import { SelectionExportBar } from "@/src/components/SelectionExportBar";
import { FeeBadge } from "@/src/components/ui/FeeBadge";
import { FilterSheet } from "@/src/components/ui/FilterSheet";
import { useFilters } from "@/src/context/filters";
import { useT } from "@/src/context/language";
import { Journal } from "@/src/data/journals";
import { useResponsive } from "@/src/hooks/use-responsive";
import { ExportFormat, exportJournals } from "@/src/lib/export";
import {
  abbreviateJournalIndex,
  formatPublishMonths,
  indexColor,
  indexLabel,
  indexTextColor,
} from "@/src/lib/format";
import {
  countActiveJournalFilters,
  emptyJournalFilters,
  fetchJournals,
  filterJournals,
  JournalFilters,
} from "@/src/lib/journals";
import { useRouter } from "expo-router";
import { Calendar, Check, GitCompare, Search, SlidersHorizontal } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const GROUPS = ["Semua", "Scopus", "Sinta"] as const;
type Group = (typeof GROUPS)[number];

export default function JurnalList() {
  const router = useRouter();
  const { t } = useT();
  const { journalFilters, setJournalFilters } = useFilters();
  const { columns, gridItemWidth, gridGap } = useResponsive();
  const [list, setList] = useState<Journal[]>([]);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<Group>("Semua");
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showFilter, setShowFilter] = useState(false);
  const [draftFilters, setDraftFilters] = useState<JournalFilters>(journalFilters);

  const patchDraft = (p: Partial<JournalFilters>) => setDraftFilters((d) => ({ ...d, ...p }));

  useEffect(() => {
    let active = true;
    fetchJournals().then(({ data }) => active && setList(data));
    return () => {
      active = false;
    };
  }, []);

  const items = useMemo(
    () => filterJournals(list, query, group, journalFilters),
    [list, query, group, journalFilters],
  );
  const activeFilterCount = countActiveJournalFilters(journalFilters);

  const allSelected = items.length > 0 && items.every((j) => selectedIds.includes(j.id));

  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleToggleSelectAll = () => {
    if (allSelected) {
      const visibleIds = new Set(items.map((j) => j.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...items.map((j) => j.id)]);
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
      Alert.alert(t("Ekspor"), t("Pilih minimal 1 jurnal terlebih dahulu."));
      return;
    }
    const selectedItems = list.filter((j) => selectedIds.includes(j.id));
    exportJournals(selectedItems, format, t);
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      {/* Latar aurora pastel dari Figma */}
      <Image
        source={require("../../../assets/images/home/aurora-bg.png")}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
      />

      {/* Header putih + bayangan: judul 24px, pencarian 43px, chip Semua/Scopus/Sinta */}
      <View
        style={{
          backgroundColor: "#FFFFFF",
          borderBottomLeftRadius: 3,
          borderBottomRightRadius: 3,
          paddingHorizontal: 18,
          paddingTop: 10,
          paddingBottom: 12,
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
          className="px-[5px] font-poppins-bold text-[24px] text-primary"
        >
          {t("Daftar Jurnal")}
        </Text>

        <View className="mt-[10px] flex-row items-center gap-[7px]">
          <View
            style={{ height: 43, borderColor: "#B9BCC4" }}
            className="flex-1 flex-row items-center gap-[12px] rounded-full border bg-white px-[14px]"
          >
            <Search size={18} color="#1B2F79" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t("Cari jurnal, penerbit, atau topik...")}
              placeholderTextColor="#898A8D"
              className="flex-1 font-poppins-medium text-[13px] text-primary"
            />
          </View>
          <Pressable
            onPress={() => {
              setDraftFilters(journalFilters);
              setShowFilter(true);
            }}
            style={{ height: 43, width: 43, borderRadius: 16, borderColor: "#B9BCC4" }}
            className="items-center justify-center border bg-white active:opacity-80"
          >
            <SlidersHorizontal size={20} color="#1B2F79" />
            {activeFilterCount > 0 && (
              <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1">
                <Text className="font-poppins-bold text-[10px] text-primary">{activeFilterCount}</Text>
              </View>
            )}
          </Pressable>
        </View>

        <View className="mt-[10px] flex-row gap-[9px]">
          {GROUPS.map((g) => (
            <Pressable
              key={g}
              onPress={() => setGroup(g)}
              style={{
                height: 28,
                minWidth: 66,
                borderColor: group === g ? "#203F6E" : "#B9BCC4",
                backgroundColor: group === g ? "#203F6E" : "#FFFFFF",
              }}
              className="items-center justify-center rounded-full border px-4"
            >
              <Text
                className={`text-xs ${group === g ? "font-poppins-semibold text-white" : "font-poppins-medium text-primary"}`}
              >
                {t(g)}
              </Text>
            </Pressable>
          ))}
        </View>

        <SelectionExportBar
          totalLabel={t("{n} Jurnal Ditemukan", { n: items.length })}
          itemCount={items.length}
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
        data={items}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: gridGap } : undefined}
        keyExtractor={(j) => j.id}
        contentContainerClassName="gap-[18px] px-[27px] pb-32 pt-5"
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isSelected = selectedIds.includes(item.id);
          return (
            <View style={gridItemWidth ? { width: gridItemWidth } : undefined}>
              <Pressable
                onPress={() =>
                  selecting
                    ? toggleSelect(item.id)
                    : router.push({ pathname: "/jurnal/[id]", params: { id: item.id } } as never)
                }
                onLongPress={() => {
                  if (!selecting) setSelecting(true);
                  if (!isSelected) toggleSelect(item.id);
                }}
                style={{
                  borderColor: selecting && isSelected ? "#203F6E" : "#E6E8EE",
                  backgroundColor: selecting && isSelected ? "#F4F8FD" : "#FFFFFF",
                  shadowColor: "#000",
                  shadowOpacity: 0.12,
                  shadowRadius: 6,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 3,
                }}
                className="grow rounded-[15px] border bg-white p-[11px] active:opacity-90"
              >
                <View className="flex-row items-start gap-[13px]">
                  <View
                    style={{
                      backgroundColor: indexColor(item.index),
                      width: 64,
                      height: 64,
                      borderRadius: 14,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text style={{ color: indexTextColor(item.index), fontSize: 20, lineHeight: 30, fontFamily: "Poppins_700Bold" }}>
                      {abbreviateJournalIndex(item.index)}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text numberOfLines={2} className="font-poppins-bold text-[11px] leading-[15px] text-primary">
                      {item.name}
                    </Text>
                    <Text className="mt-[3px] font-poppins text-[9px] text-meta">
                      {indexLabel(item.index)} · {t(item.scope)}
                    </Text>
                  </View>
                  {selecting ? (
                    <Pressable onPress={() => toggleSelect(item.id)} hitSlop={10}>
                      <View
                        className={`h-4 w-4 items-center justify-center rounded border-2 ${
                          isSelected ? "border-primary bg-primary" : "border-field bg-white"
                        }`}
                      >
                        {isSelected && <Check size={10} color="#FFFFFF" strokeWidth={3} />}
                      </View>
                    </Pressable>
                  ) : null}
                </View>

                <Text numberOfLines={1} className="mt-2 font-poppins text-[9px] text-meta">
                  {item.publisher}
                </Text>

                <View className="mt-[5px] flex-row items-center gap-[5px]">
                  <Calendar size={9} color="#999491" />
                  <Text numberOfLines={1} className="flex-1 font-poppins text-[9px] text-meta">
                    {formatPublishMonths(item.publishMonths, t)}
                  </Text>
                </View>

                <View className="mt-[8px] flex-row flex-wrap items-center gap-[6px]">
                  <FeeBadge amount={item.feeAmount} currency={item.feeCurrency} compact />
                  <Text className="font-poppins text-[9px] text-meta">· {t(item.accessType)}</Text>
                </View>

                <View className="mt-[8px] flex-row flex-wrap gap-[5px]">
                  {item.topics.slice(0, 4).map((topic) => (
                    <View
                      key={topic}
                      style={{ borderColor: "#0E69DE33", borderWidth: 0.5 }}
                      className="rounded-full bg-hl px-[6px] py-[2px]"
                    >
                      <Text className="font-poppins-medium text-[7px] uppercase tracking-[0.3px] text-brand">
                        {t(topic)}
                      </Text>
                    </View>
                  ))}
                </View>

                {!selecting && (
                  <Pressable
                    onPress={() => router.push({ pathname: "/compare", params: { j: item.id } })}
                    style={{ height: 29, borderColor: "#D5DAE6", borderRadius: 10 }}
                    className="mt-[10px] flex-row items-center justify-center gap-[7px] self-start border bg-white px-[12px] active:opacity-80"
                  >
                    <GitCompare size={14} color="#203F6E" />
                    <Text className="font-poppins-semibold text-[10px] text-primary">
                      {t("Bandingkan Jurnal")}
                    </Text>
                  </Pressable>
                )}
              </Pressable>
            </View>
          );
        }}
        ListEmptyComponent={
          <Text className="mt-10 text-center font-poppins text-sm text-muted">
            {t("Jurnal tidak ditemukan.")}
          </Text>
        }
      />

      <FilterSheet
        visible={showFilter}
        title="Filter Jurnal"
        onClose={() => setShowFilter(false)}
        onReset={() => setDraftFilters(emptyJournalFilters)}
        onApply={() => {
          setJournalFilters(draftFilters);
          setShowFilter(false);
        }}
      >
        <JournalFilterFields draft={draftFilters} onPatch={patchDraft} />
      </FilterSheet>
    </SafeAreaView>
  );
}
