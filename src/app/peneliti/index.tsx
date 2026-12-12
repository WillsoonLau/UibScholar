import { FilterSheet } from "@/src/components/ui/FilterSheet";
import { MultiSelect } from "@/src/components/ui/MultiSelect";
import { ScreenHeader as ScreenHeaderRow } from "@/src/components/ui/ScreenHeader";
import { useT } from "@/src/context/language";
import { STUDY_PROGRAMS } from "@/src/data/programs";
import { useResponsive } from "@/src/hooks/use-responsive";
import { stripTitles } from "@/src/lib/format";
import { getResearchers, uniqueTopics } from "@/src/lib/search";
import { useRouter } from "expo-router";
import { ChevronRight, Search, SlidersHorizontal } from "lucide-react-native";
import { useMemo, useState } from "react";
import { FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Warna avatar mengikuti palet di Figma
const AVATAR_COLORS = ["#FFD9A8", "#6D7489", "#1F3BB8", "#D9493A", "#182340", "#2B50E0", "#D8D0B8"];
const avatarColor = (name: string) => AVATAR_COLORS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR_COLORS.length];

type RoleFilter = "semua" | "dosen" | "mahasiswa";

/** Heuristik: nama dengan gelar akademik → Dosen */
function getRole(name: string): "dosen" | "mahasiswa" {
  if (
    name.includes(",") ||
    /\b(S\.|M\.|Dr\.|Prof\.|Ir\.|M\.T\.|M\.Kom\.|S\.Kom\.|S\.E\.|M\.Ak\.|S\.H\.|M\.H\.)/i.test(name)
  ) {
    return "dosen";
  }
  return "mahasiswa";
}

/** Mapping program studi → fakultas (sama dengan di [name].tsx) */
function getFaculty(program: string): string {
  const p = (program ?? "").toLowerCase();
  if (p.includes("sistem informasi") || p.includes("teknik informatika") || p.includes("komputer")) {
    return "Ilmu Komputer";
  }
  if (p.includes("manajemen") || p.includes("akuntansi") || p.includes("pariwisata") || p.includes("bisnis")) {
    return "Bisnis dan Manajemen";
  }
  if (p.includes("sipil") || p.includes("arsitektur") || p.includes("elektro") || p.includes("teknik")) {
    return "Teknik Sipil dan Perencanaan";
  }
  if (p.includes("hukum")) return "Hukum";
  return "Ilmu Komputer";
}

const FACULTIES = [
  ...new Set(STUDY_PROGRAMS.map((p) => getFaculty(p))),
].sort((a, b) => a.localeCompare(b));

interface FilterState {
  role: RoleFilter;
  fakultas: string[];
  programStudi: string[];
  bidangKeahlian: string[];
}

const defaultFilter: FilterState = {
  role: "semua",
  fakultas: [],
  programStudi: [],
  bidangKeahlian: [],
};

export default function Peneliti() {
  const router = useRouter();
  const { t } = useT();
  const { columns, gridItemWidth, gridGap } = useResponsive();

  const [query, setQuery] = useState("");
  const [showFilterModal, setShowFilterModal] = useState(false);

  const [appliedFilter, setAppliedFilter] = useState<FilterState>(defaultFilter);
  const [draftFilter, setDraftFilter] = useState<FilterState>(defaultFilter);

  const allResearchers = useMemo(() => getResearchers(), []);
  const expertiseOptions = useMemo(() => uniqueTopics(), []);

  const filtered = useMemo(() => {
    let list = allResearchers;

    if (appliedFilter.role !== "semua") {
      list = list.filter((p) => getRole(p.name) === appliedFilter.role);
    }

    if (appliedFilter.fakultas.length > 0) {
      list = list.filter((p) =>
        p.programs.some((pr) => appliedFilter.fakultas.includes(getFaculty(pr))),
      );
    }

    if (appliedFilter.programStudi.length > 0) {
      list = list.filter((p) =>
        p.programs.some((pr) => appliedFilter.programStudi.includes(pr)),
      );
    }

    if (appliedFilter.bidangKeahlian.length > 0) {
      const selected = appliedFilter.bidangKeahlian.map((k) => k.toLowerCase());
      list = list.filter((p) =>
        p.keywords.some((k) => selected.includes(k.toLowerCase())),
      );
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q));
    }

    return list;
  }, [allResearchers, appliedFilter, query]);

  const activeFilterCount =
    (appliedFilter.role !== "semua" ? 1 : 0) +
    appliedFilter.fakultas.length +
    appliedFilter.programStudi.length +
    appliedFilter.bidangKeahlian.length;

  function openModal() {
    setDraftFilter({ ...appliedFilter });
    setShowFilterModal(true);
  }

  function applyFilter() {
    setAppliedFilter({ ...draftFilter });
    setShowFilterModal(false);
  }

  function resetDraft() {
    setDraftFilter(defaultFilter);
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header putih + bayangan (Figma): judul, pencarian, chip peran */}
      <View style={{ shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 8, zIndex: 1 }} className="rounded-b-[3px] bg-white">
      <ScreenHeaderRow title={t("Nama Peneliti")} flat />

      {/* Search Bar + Filter Icon */}
      <View className="mx-[18px] flex-row items-center gap-[7px]">
        <View className="h-[43px] flex-1 flex-row items-center gap-2 rounded-full border border-[#B9BCC4] bg-white px-4">
          <Search size={18} color="#1F3F6E" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t("Cari nama peneliti....")}
            placeholderTextColor="#9AA3B2"
            className="flex-1 font-poppins text-sm text-primary"
          />
        </View>

        <Pressable
          onPress={openModal}
          className="h-[43px] w-[43px] items-center justify-center rounded-full border border-[#B9BCC4] bg-white active:opacity-80"
          hitSlop={6}
        >
          <SlidersHorizontal size={18} color="#1F3F6E" />
          {activeFilterCount > 0 && (
            <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1">
              <Text className="font-poppins-bold text-[10px] text-primary">
                {activeFilterCount}
              </Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* Role Chip Filters */}
      <View className="mt-[10px] flex-row gap-[6px] px-[18px] pb-[11px]">
        {(["semua", "dosen", "mahasiswa"] as RoleFilter[]).map((role) => {
          const active = appliedFilter.role === role;
          const label = role.charAt(0).toUpperCase() + role.slice(1);
          return (
            <Pressable
              key={role}
              onPress={() => setAppliedFilter((prev) => ({ ...prev, role }))}
              style={{
                minWidth: role === "semua" ? 100 : 74,
                height: 35,
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 16,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: active ? "#1F3F6E" : "#787878",
                backgroundColor: active ? "#1F3F6E" : "#FFFFFF",
              }}
            >
              <Text
                className={active ? "font-poppins-semibold text-[12px] text-white" : "font-poppins-semibold text-[12px] text-primary"}
              >
                {t(label)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      </View>

      <View className="flex-1">
      <Image source={require("../../../assets/images/home/aurora-bg.png")} resizeMode="cover" style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]} />
      {/* Researcher List */}
      <FlatList
        key={columns}
        data={filtered}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: gridGap } : undefined}
        keyExtractor={(p) => p.name}
        contentContainerClassName="gap-[17px] px-[27px] pb-10 pt-[11px]"
        renderItem={({ item }) => (
          <View style={gridItemWidth ? { width: gridItemWidth } : undefined}>
            <Pressable
              onPress={() =>
                router.push({ pathname: "/peneliti/[name]", params: { name: item.name } })
              }
              className="min-h-[80px] grow flex-row items-center gap-[17px] rounded-[12px] border border-card bg-white px-4 py-3 shadow-sm active:opacity-80"
            >
              <View className="h-[50px] w-[50px] items-center justify-center rounded-full" style={{ backgroundColor: avatarColor(item.name) }}>
                <Text className="font-poppins-bold text-[20px] text-white">
                  {stripTitles(item.name).charAt(0).toUpperCase()}
                </Text>
              </View>
              <View className="flex-1">
                <Text numberOfLines={1} className="font-poppins-bold text-[12px] text-primary">
                  {stripTitles(item.name)}
                </Text>
                <Text className="font-poppins-medium text-[10px] text-meta">
                  {item.programs.map((pr) => t(pr)).join(", ")}
                </Text>
                <Text className="font-poppins-medium text-[10px] text-meta">
                  {t("{n} karya penelitian", { n: item.count })}
                </Text>
              </View>
              <ChevronRight size={18} color="#787878" />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <Text className="mt-10 text-center font-poppins text-sm text-muted">
            {t("Peneliti tidak ditemukan.")}
          </Text>
        }
      />

      </View>

      {/* Pop-up Filter Peneliti */}
      <FilterSheet
        visible={showFilterModal}
        title="Filter Peneliti"
        onClose={() => setShowFilterModal(false)}
        onReset={resetDraft}
        onApply={applyFilter}
      >
        {/* Role Chips */}
        <View className="flex-row flex-wrap gap-2">
          {(["semua", "dosen", "mahasiswa"] as RoleFilter[]).map((role) => {
            const active = draftFilter.role === role;
            const label = role.charAt(0).toUpperCase() + role.slice(1);
            return (
              <Pressable
                key={role}
                onPress={() => setDraftFilter((prev) => ({ ...prev, role }))}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 7,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: active ? "#1F3F6E" : "#D1D5DB",
                  backgroundColor: active ? "#1F3F6E" : "#FFFFFF",
                }}
              >
                <Text
                  className={active ? "font-poppins-semibold text-sm text-white" : "font-poppins text-sm text-primary"}
                >
                  {t(label)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Fakultas (dropdown tanpa search bar) */}
        <MultiSelect
          label={t("Fakultas")}
          values={draftFilter.fakultas}
          options={FACULTIES}
          searchable={false}
          onChange={(v) => setDraftFilter((prev) => ({ ...prev, fakultas: v }))}
        />

        {/* Program Studi (dropdown tanpa search bar) */}
        <MultiSelect
          label={t("Program Studi")}
          values={draftFilter.programStudi}
          options={STUDY_PROGRAMS}
          searchable={false}
          onChange={(v) => setDraftFilter((prev) => ({ ...prev, programStudi: v }))}
        />

        {/* Bidang Keahlian (dropdown dengan search bar seperti Topik artikel) */}
        <MultiSelect
          label={t("Bidang Keahlian")}
          values={draftFilter.bidangKeahlian}
          options={expertiseOptions}
          searchable
          searchPlaceholder={t("Cari bidang keahlian...")}
          onChange={(v) => setDraftFilter((prev) => ({ ...prev, bidangKeahlian: v }))}
        />
      </FilterSheet>
    </SafeAreaView>
  );
}
