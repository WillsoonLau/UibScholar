import { FeeBadge } from "@/src/components/ui/FeeBadge";
import { useT } from "@/src/context/language";
import { Journal } from "@/src/data/journals";
import { abbreviateJournalIndex, formatPublishMonths, indexColor, indexLabel, indexTextColor } from "@/src/lib/format";
import { Award, BookOpen, Building2, Calendar } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

type Props = {
  journal: Journal;
  onPress?: () => void;
};

/** Kartu jurnal publikasi: gaya sama dengan ResearchCard. */
export function JournalCard({ journal, onPress }: Props) {
  const { t } = useT();
  return (
    <Pressable
      onPress={onPress}
      style={{ borderColor: "#E6E8EE", shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 }}
      className="min-h-[148px] grow flex-row gap-[13px] rounded-[15px] border bg-white p-[10px] active:opacity-90"
    >
      {/* Kotak Index Jurnal */}
      <View
        style={{ backgroundColor: indexColor(journal.index), width: 64, height: 83, borderRadius: 12 }}
        className="items-center justify-center"
      >
        <Text style={{ color: indexTextColor(journal.index), fontSize: 20, fontFamily: "Poppins_700Bold", lineHeight: 30 }}>
          {abbreviateJournalIndex(journal.index)}
        </Text>
      </View>

      <View className="flex-1">
        <Text numberOfLines={2} className="font-poppins-bold text-[11px] leading-[15px] text-primary">
          {journal.name}
        </Text>

        <View className="mt-2 flex-row items-center gap-[6px]">
          <Building2 size={9} color="#999491" />
          <Text numberOfLines={1} className="flex-1 font-poppins-medium text-[9px] text-meta">
            {journal.publisher}
          </Text>
        </View>
        <View className="mt-[3px] flex-row items-center gap-[6px]">
          <Award size={9} color="#999491" />
          <Text numberOfLines={1} className="flex-1 font-poppins-medium text-[9px] text-meta">
            {indexLabel(journal.index)}
          </Text>
        </View>
        <View className="mt-[3px] flex-row items-center gap-[6px]">
          <BookOpen size={9} color="#999491" />
          <Text numberOfLines={1} className="flex-1 font-poppins-medium text-[9px] text-meta">
            {t(journal.scope)}
          </Text>
        </View>
        <View className="mt-[3px] flex-row items-center gap-[6px]">
          <Calendar size={9} color="#999491" />
          <Text numberOfLines={1} className="flex-1 font-poppins-medium text-[9px] text-meta">
            {formatPublishMonths(journal.publishMonths, t)}
          </Text>
        </View>

        <View className="mt-auto border-t border-line/60 pt-[5px]">
          <FeeBadge amount={journal.feeAmount} currency={journal.feeCurrency} compact />
        </View>
      </View>
    </Pressable>
  );
}
