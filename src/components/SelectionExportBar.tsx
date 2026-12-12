import { useT } from "@/src/context/language";
import { ExportFormat } from "@/src/lib/export";
import { CheckSquare, Download, FileSpreadsheet, X } from "lucide-react-native";
import { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

type Props = {
  totalLabel: string;
  itemCount: number;
  selecting: boolean;
  selectedCount: number;
  allSelected: boolean;
  onStartSelect: () => void;
  onCancelSelect: () => void;
  onToggleSelectAll: () => void;
  onExport: (format: ExportFormat) => void;
};

/** Tombol kecil Figma: tinggi 28, border tipis, teks 10px SemiBold. */
function Chip({
  onPress,
  children,
  bg = "#FFFFFF",
  border = "#E3E5EC",
}: {
  onPress: () => void;
  children: ReactNode;
  bg?: string;
  border?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{ height: 28, backgroundColor: bg, borderColor: border, borderRadius: 9 }}
      className="flex-row items-center gap-[6px] border px-[10px] active:opacity-80"
    >
      {children}
    </Pressable>
  );
}

/**
 * Bilah aksi di bagian atas daftar penelitian untuk memilih beberapa item
 * dan mengekspor ke Excel atau CSV (Figma: "12 Hasil Ditemukan" + Pilih / Export Excel / Export CSV).
 */
export function SelectionExportBar({
  totalLabel,
  itemCount,
  selecting,
  selectedCount,
  allSelected,
  onStartSelect,
  onCancelSelect,
  onToggleSelectAll,
  onExport,
}: Props) {
  const { t } = useT();
  const has = selectedCount > 0;

  return (
    <View className="mt-2">
      <Text className="font-poppins-semibold text-[10px] text-heading">
        {selecting ? t("{n} dipilih", { n: selectedCount }) : totalLabel}
      </Text>

      {itemCount > 0 && (
        <View className="mt-[7px] flex-row flex-wrap items-center gap-[9px]">
          {selecting ? (
            <>
              <Chip onPress={onToggleSelectAll}>
                <Text className="font-poppins-semibold text-[10px] text-heading">
                  {allSelected ? t("Batal Pilih Semua") : t("Pilih Semua")}
                </Text>
              </Chip>
              <Chip onPress={onCancelSelect}>
                <X size={13} color="#7A8494" />
                <Text className="font-poppins-semibold text-[10px] text-muted">{t("Batal")}</Text>
              </Chip>
            </>
          ) : (
            <Chip onPress={onStartSelect}>
              <CheckSquare size={14} color="#1B2F79" />
              <Text className="font-poppins-semibold text-[10px] text-heading">{t("Pilih")}</Text>
            </Chip>
          )}

          <Chip
            onPress={() => onExport("excel")}
            bg={has ? "#209655" : "#FFFFFF"}
            border={has ? "#209655" : "#E3E5EC"}
          >
            <FileSpreadsheet size={15} color={has ? "#FFFFFF" : "#209655"} />
            <Text style={{ color: has ? "#FFFFFF" : "#209655" }} className="font-poppins-semibold text-[10px]">
              {has ? `${t("Export Excel")} (${selectedCount})` : t("Export Excel")}
            </Text>
          </Chip>

          <Chip
            onPress={() => onExport("csv")}
            bg={has ? "#1B2F79" : "#FFFFFF"}
            border={has ? "#1B2F79" : "#E3E5EC"}
          >
            <Download size={15} color={has ? "#FFFFFF" : "#1B2F79"} />
            <Text style={{ color: has ? "#FFFFFF" : "#1B2F79" }} className="font-poppins-semibold text-[10px]">
              {has ? `${t("Export CSV")} (${selectedCount})` : t("Export CSV")}
            </Text>
          </Chip>
        </View>
      )}
    </View>
  );
}
