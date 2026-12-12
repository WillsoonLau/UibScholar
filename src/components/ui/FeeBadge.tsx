import { useT } from "@/src/context/language";
import { Currency } from "@/src/data/journals";
import { formatFeeAmount } from "@/src/lib/format";
import { Text, View } from "react-native";

type Props = {
  amount: number;
  currency: Currency;
  compact?: boolean;
};

/**
 * Menampilkan biaya publikasi jurnal beserta logo/badge mata uang USD atau IDR.
 */
export function FeeBadge({ amount, currency, compact = false }: Props) {
  const { t } = useT();
  const isUsd = currency === "USD";
  const isFree = amount <= 0;

  const amountText = isFree
    ? `${t("Gratis")} (${isUsd ? "$0" : "Rp 0"})`
    : formatFeeAmount(amount, currency);

  // Figma "Tag": pil #EAF2FF, border 0.5px #0E69DE52, teks #0E69DE 9px Bold kapital.
  return (
    <View className="flex-row flex-wrap items-center gap-[6px]">
      <View
        style={{
          backgroundColor: "#EAF2FF",
          borderColor: "#0E69DE52",
          borderWidth: 0.5,
          borderRadius: 12,
          paddingHorizontal: compact ? 8 : 10,
          height: compact ? 18 : 22,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          style={{
            color: "#0E69DE",
            fontSize: compact ? 9 : 10,
            fontFamily: "Poppins_700Bold",
            letterSpacing: 0.45,
            textTransform: "uppercase",
          }}
        >
          {currency}
        </Text>
      </View>

      <Text
        className={
          compact
            ? "font-poppins-medium text-[9px] text-primary"
            : "font-poppins-semibold text-sm text-primary"
        }
      >
        {amountText}
      </Text>
    </View>
  );
}
