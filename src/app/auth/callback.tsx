import { tr, useT } from "@/src/context/language";
import { supabase } from "@/src/lib/supabase";
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Param = string | string[] | undefined;

type CallbackParams = {
  token_hash?: Param;
  type?: Param;
  code?: Param;
  error?: Param;
  error_description?: Param;
};

function first(value: Param): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

// Supabase dapat mengirim data melalui query (?...) atau fragment (#...).
function getLinkParams(url: string | null): URLSearchParams {
  const source = url ?? "";
  const hashIndex = source.indexOf("#");
  const questionIndex = source.indexOf("?");

  const query = questionIndex >= 0
    ? source.slice(
        questionIndex + 1,
        hashIndex > questionIndex ? hashIndex : undefined
      )
    : "";
  const fragment = hashIndex >= 0 ? source.slice(hashIndex + 1) : "";

  const result = new URLSearchParams(query);
  new URLSearchParams(fragment).forEach((value, key) => {
    result.set(key, value);
  });
  return result;
}

// Jika URL recovery salah diarahkan ke callback, teruskan tokennya ke
// halaman reset password. Jangan memproses recovery sebagai verifikasi signup.
async function forwardRecovery(params: URLSearchParams) {
  const target = new URL(Linking.createURL("auth/reset-password"));
  const tokenHash = params.get("token_hash");
  const code = params.get("code");
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");

  if (tokenHash) {
    target.searchParams.set("token_hash", tokenHash);
    target.searchParams.set("type", "recovery");
  } else if (code) {
    target.searchParams.set("code", code);
    target.searchParams.set("type", "recovery");
  } else if (accessToken && refreshToken) {
    target.hash = new URLSearchParams({
      access_token: accessToken,
      refresh_token: refreshToken,
      type: "recovery",
    }).toString();
  } else {
    throw new Error("Tautan pemulihan tidak memiliki token yang valid.");
  }

  if (Platform.OS === "web" && typeof window !== "undefined") {
    window.location.replace(target.toString());
  } else {
    await Linking.openURL(target.toString());
  }
}

export default function AuthCallback() {
  const router = useRouter();
  const { t } = useT();
  const params = useLocalSearchParams<CallbackParams>();
  const incomingUrl = Linking.useURL();
  const handled = useRef(false);
  const [message, setMessage] = useState("Memverifikasi email...");

  useEffect(() => {
    if (handled.current) return;

    const currentUrl =
      Platform.OS === "web" && typeof window !== "undefined"
        ? window.location.href
        : incomingUrl;
    const link = getLinkParams(currentUrl);

    const tokenHash = first(params.token_hash) || link.get("token_hash") || "";
    const tokenType = first(params.type) || link.get("type") || "";
    const code = first(params.code) || link.get("code") || "";
    const accessToken = link.get("access_token") || "";
    const refreshToken = link.get("refresh_token") || "";
    const routeError =
      first(params.error_description) ||
      link.get("error_description") ||
      first(params.error) ||
      link.get("error") ||
      "";

    // Pada native, deep link dapat tiba sesaat setelah layar dirender.
    if (
      Platform.OS !== "web" &&
      !incomingUrl &&
      !tokenHash &&
      !code &&
      !routeError
    ) {
      return;
    }

    handled.current = true;

    const showFailure = (reason: string) => {
      setMessage("Verifikasi gagal.");
      const title = tr("Verifikasi gagal");

      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.alert(`${title}\n${reason}`);
        router.replace("/login");
      } else {
        Alert.alert(
          title,
          reason,
          [
            {
              text: tr("Ke Halaman Masuk"),
              onPress: () => router.replace("/login"),
            },
          ],
          { cancelable: false }
        );
      }
    };

    void (async () => {
      try {
        if (routeError) throw new Error(routeError);

        if (tokenType === "recovery") {
          const recoveryParams = new URLSearchParams(link);
          if (tokenHash) recoveryParams.set("token_hash", tokenHash);
          if (code) recoveryParams.set("code", code);
          await forwardRecovery(recoveryParams);
          return;
        }

        if (tokenHash) {
          if (tokenType !== "signup" && tokenType !== "email") {
            throw new Error("Jenis tautan verifikasi email tidak valid.");
          }
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: tokenType,
          });
          if (error) throw error;
        } else if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            // Pada Web, Supabase mungkin sudah menukar kode secara otomatis.
            const { data: current } = await supabase.auth.getUser();
            if (!current.user?.email_confirmed_at) throw error;
          }
        } else if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) throw error;
        } else {
          // detectSessionInUrl pada Web dapat lebih dulu memproses URL.
          // Jangan menyatakan berhasil tanpa konfirmasi status email.
          const { data: current, error } = await supabase.auth.getUser();
          if (error || !current.user?.email_confirmed_at) {
            throw new Error(
              "Tautan verifikasi tidak valid, kedaluwarsa, atau sudah digunakan."
            );
          }
        }

        setMessage("Email berhasil diverifikasi. Mengarahkan ke halaman masuk...");

        // Jangan tinggalkan token sensitif di alamat browser.
        if (Platform.OS === "web" && typeof window !== "undefined") {
          window.history.replaceState(
            window.history.state,
            "",
            window.location.pathname
          );
        }

        // Verifikasi email tidak berarti akun sudah mendapat approval admin.
        const { error: signOutError } = await supabase.auth.signOut({
          scope: "local",
        });
        if (signOutError) {
          console.warn("SIGN OUT AFTER VERIFICATION:", signOutError);
        }
        router.replace("/login");
      } catch (error) {
        console.error("EMAIL CALLBACK ERROR:", error);
        showFailure(
          error instanceof Error
            ? error.message
            : tr("Tautan verifikasi tidak valid atau kedaluwarsa.")
        );
      }
    })();
  }, [
    incomingUrl,
    params.token_hash,
    params.type,
    params.code,
    params.error,
    params.error_description,
    router,
  ]);

  // Struktur tampilan sama dengan callback asli UIBScholar.
  return (
    <SafeAreaView className="flex-1 bg-surface">
      <View className="flex-1 items-center justify-center px-8">
        <ActivityIndicator size="large" />
        <Text className="mt-5 text-center font-poppins-medium text-base text-primary">
          {t(message)}
        </Text>
      </View>
    </SafeAreaView>
  );
}
