import { useT } from "@/src/context/language";
import {
  abbreviateJournalIndex,
  formatCitationAuthor,
  indexColor,
  indexLabel,
  indexTextColor,
} from "@/src/lib/format";
import { Research } from "@/src/types/research";
import { Award, Bookmark, BookOpen, Building2, Check, User } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

type Props = {
  item: Research;
  saved?: boolean;
  onToggleSave?: () => void;
  onPress?: () => void;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  onLongPress?: () => void;
};

export function ResearchCard({
  item,
  saved = false,
  onToggleSave,
  onPress,
  selectable = false,
  selected = false,
  onToggleSelect,
  onLongPress,
}: Props) {
  const { formatDate } = useT();
  const authorCitation = formatCitationAuthor(item.author, item.authors);
  const abbrev = item.journalIndex ? abbreviateJournalIndex(item.journalIndex) : "–";
  const bgColor = item.journalIndex ? indexColor(item.journalIndex) : "#4A80C4";
  const textColor = item.journalIndex ? indexTextColor(item.journalIndex) : "#FFFFFF";

  return (
    <Pressable
      onPress={selectable ? onToggleSelect : onPress}
      onLongPress={onLongPress}
      style={{
        borderColor: selectable && selected ? "#203F6E" : "#E6E8EE",
        backgroundColor: selectable && selected ? "#F4F8FD" : "#FFFFFF",
        shadowColor: "#000",
        shadowOpacity: 0.12,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 3,
      }}
      className="min-h-[148px] grow flex-row gap-[13px] rounded-[15px] border bg-white p-[10px] active:opacity-90"
    >
      {/* Kotak Index Jurnal (Figma: 64x83) */}
      <View
        style={{ backgroundColor: bgColor, width: 64, height: 83, borderRadius: 12 }}
        className="items-center justify-center"
      >
        <Text style={{ color: textColor, fontSize: 20, fontFamily: "Poppins_700Bold", lineHeight: 30 }}>
          {abbrev}
        </Text>
      </View>

      {/* Konten Informasi Penelitian */}
      <View className="flex-1">
        {/* Judul & Tombol Simpan */}
        <View className="flex-row items-start justify-between gap-2">
          <Text
            numberOfLines={2}
            className="flex-1 font-poppins-bold text-[11px] leading-[15px] text-primary"
          >
            {item.title}
          </Text>
          {selectable ? (
            <Pressable onPress={onToggleSelect} hitSlop={10}>
              <View
                className={`h-4 w-4 items-center justify-center rounded border-2 ${
                  selected ? "border-primary bg-primary" : "border-field bg-white"
                }`}
              >
                {selected && <Check size={10} color="#FFFFFF" strokeWidth={3} />}
              </View>
            </Pressable>
          ) : (
            onToggleSave && (
              <Pressable onPress={onToggleSave} hitSlop={10} className="pr-0.5">
                <Bookmark
                  size={15}
                  color={saved ? "#F5B301" : "#203F6E"}
                  fill={saved ? "#F5B301" : "transparent"}
                />
              </Pressable>
            )
          )}
        </View>

        {/* Penulis (gaya sitasi), institusi, indexing, jurnal: 9px Medium #999491 */}
        <View className="mt-2 gap-[3px]">
          <View className="flex-row items-center gap-[6px]">
            <User size={9} color="#999491" />
            <Text numberOfLines={1} className="flex-1 font-poppins-medium text-[9px] text-meta">
              {authorCitation}
            </Text>
          </View>
          <View className="flex-row items-center gap-[6px]">
            <Building2 size={9} color="#999491" />
            <Text numberOfLines={1} className="flex-1 font-poppins-medium text-[9px] text-meta">
              {item.institution}
            </Text>
          </View>
          {item.journalIndex ? (
            <View className="flex-row items-center gap-[6px]">
              <Award size={9} color="#999491" />
              <Text numberOfLines={1} className="flex-1 font-poppins-medium text-[9px] text-meta">
                {indexLabel(item.journalIndex)}
              </Text>
            </View>
          ) : null}
          <View className="flex-row items-center gap-[6px]">
            <BookOpen size={9} color="#999491" />
            <Text numberOfLines={1} className="flex-1 font-poppins-medium text-[9px] text-meta">
              {item.journal}
            </Text>
          </View>
        </View>

        {/* Tanggal Publikasi */}
        <View className="mt-auto border-t border-line/60 pt-[5px]">
          <Text className="font-poppins-medium text-[8px] text-meta">{formatDate(item.publishedAt)}</Text>
        </View>
      </View>
    </Pressable>
  );
}
