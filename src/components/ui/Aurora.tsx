import { Image, StyleSheet } from "react-native";

/** Latar aurora pastel dari Figma; taruh sebagai anak pertama layar. */
export function Aurora() {
  return (
    <Image
      source={require("../../../assets/images/home/aurora-bg.png")}
      resizeMode="cover"
      style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]}
    />
  );
}
