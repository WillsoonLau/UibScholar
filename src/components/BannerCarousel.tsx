import { useResponsive } from "@/src/hooks/use-responsive";
import { useState } from "react";
import { FlatList, Image, NativeScrollEvent, NativeSyntheticEvent, View } from "react-native";

// Banner iklan dari Figma (343x143 @2x), urutan sama seperti di desain.
const banners = [
  { id: "1", source: require("../../assets/images/home/banner-1.png") },
  { id: "2", source: require("../../assets/images/home/banner-2.png") },
  { id: "3", source: require("../../assets/images/home/banner-3.png") },
];

const GAP = 29; // Figma: jarak antar banner = 372 - 343
const HEIGHT = 143;
const RADIUS = 17.63;

export function BannerCarousel() {
  const { contentWidth, gridItemWidth } = useResponsive();
  // HP: satu banner selebar kolom (maks 343 seperti Figma). Tablet: selebar kartu grid.
  const itemWidth = gridItemWidth ?? Math.min(343, contentWidth - 54);
  const [index, setIndex] = useState(0);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / (itemWidth + GAP)));
  };

  return (
    <View>
      <FlatList
        data={banners}
        keyExtractor={(b) => b.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={itemWidth + GAP}
        decelerationRate="fast"
        ItemSeparatorComponent={() => <View style={{ width: GAP }} />}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: gridItemWidth ? 0 : Math.max(0, (contentWidth - 54 - itemWidth) / 2) }}
        renderItem={({ item }) => (
          <Image
            source={item.source}
            resizeMode="cover"
            style={{ width: itemWidth, height: HEIGHT, borderRadius: RADIUS }}
          />
        )}
      />

      {/* Indikator Figma: pil aktif + titik kecil, tinggi 7 */}
      <View className="mt-[9px] flex-row items-center justify-center gap-[5px]">
        {banners.map((b, i) => (
          <View
            key={b.id}
            style={{ height: 7, width: i === index ? 26 : 7, borderRadius: 4 }}
            className={i === index ? "bg-[#1B3A73]" : "bg-[#9FB3D6]"}
          />
        ))}
      </View>
    </View>
  );
}
