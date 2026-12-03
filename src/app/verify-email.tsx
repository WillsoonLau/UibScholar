
import { useT } from "@/src/context/language";
import { Button } from "@/src/components/ui/Button";
import { ScreenHeader } from "@/src/components/ui/ScreenHeader";
import { supabase } from "@/src/lib/supabase";
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function VerifyEmail() {
  const router = useRouter();
  const { t, language } = useT();

  const params = useLocalSearchParams<{
    email?: string | string[];
  }>();

  const email = (
    Array.isArray(params.email)
      ? params.email[0] ?? ""
      : params.email ?? ""
  )
    .trim()
    .toLowerCase();

  const [sending, setSending] = useState(false);

  const showMessage = (title: string, message: string) => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.alert(`${title}\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const resend = async () => {
    if (sending || !email) return;

    setSending(true);

    try {
      // Callback sama dengan proses registrasi.
      // Tidak menggunakan parameter role.
      const redirectTo = Linking.createURL("auth/callback");

      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: redirectTo,
        },
      });

      if (error) {
        showMessage(t("Gagal mengirim"), error.message);
        return;
      }

      showMessage(
        t("Email dikirim"),
        t("Tautan verifikasi baru telah dikirim.")
      );
    } catch (error) {
      showMessage(
        t("Gagal mengirim"),
        error instanceof Error
          ? error.message
          : t("Gagal mengirim")
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <ScreenHeader title={t("Verifikasi Email")} />

      <ScrollView
        contentContainerClassName="flex-grow items-center justify-center px-8 py-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text className="mb-5 text-5xl">✉️</Text>

        <Text className="mb-3 text-center font-poppins-bold text-2xl text-primary">
          {t("Periksa email kamu")}
        </Text>

        <Text className="mb-2 text-center font-poppins text-sm text-muted">
          {t("Kami mengirim tautan verifikasi ke:")}
        </Text>

        <Text className="mb-6 text-center font-poppins-semibold text-base text-black">
          {email}
        </Text>

        <Text className="mb-8 text-center font-poppins text-sm text-muted">
          {language === "en"
            ? "Open that email, then tap the Email Verification link. Once your email is verified, UIBScholar will take you to the sign-in page."
            : "Buka email tersebut, lalu tekan tautan Verifikasi Email. Setelah email terverifikasi, UIBScholar akan mengarahkan kamu ke halaman masuk."}
          {"\n\n"}
          {t("Periksa juga folder Spam jika email belum terlihat.")}
        </Text>

        <View className="w-full gap-3">
          <Button
            label={t("Kirim ulang email")}
            onPress={resend}
            loading={sending}
            disabled={sending}
          />

          <Button
            label={t("Kembali ke Halaman Masuk")}
            onPress={() => router.replace("/login")}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
