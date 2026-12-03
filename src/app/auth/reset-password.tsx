import { useT } from "@/src/context/language";
import { Button } from "@/src/components/ui/Button";
import { Image } from "@/src/components/ui/Image";
import { Input } from "@/src/components/ui/Input";
import { MAX_FORM_WIDTH, useResponsive } from "@/src/hooks/use-responsive";
import { recoverySupabase } from "@/src/lib/supabase";
import type { Session } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import {
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type ResetParams = {
  token_hash?: string | string[];
  type?: string | string[];
  code?: string | string[];
  error?: string | string[];
  error_code?: string | string[];
  error_description?: string | string[];
};

function getParam(
  value: string | string[] | undefined
): string {
  return Array.isArray(value)
    ? value[0] ?? ""
    : value ?? "";
}

// Ambil parameter yang dikirim Supabase, baik melalui query maupun URL fragment.
function getRecoveryParams(url: string | null): URLSearchParams {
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

export default function ResetPassword() {
  const router = useRouter();
  const { authPadding } = useResponsive();
  const { t } = useT();

  const params = useLocalSearchParams<ResetParams>();
  const incomingUrl = Linking.useURL();
  const currentUrl = Platform.OS === "web" && typeof window !== "undefined"
    ? window.location.href
    : incomingUrl;
  const linkParams = getRecoveryParams(currentUrl);

  const tokenHash = getParam(params.token_hash) || linkParams.get("token_hash") || "";
  const tokenType = getParam(params.type) || linkParams.get("type") || "";
  const authorizationCode = getParam(params.code) || linkParams.get("code") || "";
  const accessToken = linkParams.get("access_token") || "";
  const refreshToken = linkParams.get("refresh_token") || "";

  const routeError =
    getParam(params.error_description) ||
    linkParams.get("error_description") ||
    getParam(params.error) ||
    linkParams.get("error") ||
    "";

  const errorCode = getParam(params.error_code) || linkParams.get("error_code") || "";

  // Token hash dan implicit tokens selalu harus berasal dari link recovery.
  // Authorization code PKCE kadang tidak menyertakan parameter type.
  const hasRecoveryToken =
    (Boolean(tokenHash) && tokenType === "recovery") ||
    (Boolean(accessToken && refreshToken) && tokenType === "recovery") ||
    (Boolean(authorizationCode) && (!tokenType || tokenType === "recovery"));

  const [verifying, setVerifying] = useState(false);
  const [recoveryReady, setRecoveryReady] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [invalidToken, setInvalidToken] = useState(false);

  const passwordChecks = [
    {
      label: t("Minimal 8 karakter"),
      valid: password.length >= 8,
    },
    {
      label: t("Huruf kapital (A-Z)"),
      valid: /[A-Z]/.test(password),
    },
    {
      label: t("Huruf kecil (a-z)"),
      valid: /[a-z]/.test(password),
    },
    {
      label: t("Angka (0-9)"),
      valid: /[0-9]/.test(password),
    },
    {
      label: t("Karakter khusus (!@#$%)"),
      valid: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const isPasswordValid = passwordChecks.every(
    (item) => item.valid
  );

  const isConfirmValid =
    confirmPassword.length > 0 &&
    password === confirmPassword;

  const backToLogin = () => {
    router.replace("/login");
  };

  const onVerifyResetLink = async () => {
    if (!hasRecoveryToken || routeError || errorCode) {
      setInvalidToken(true);
      setError(
        t("Tautan reset tidak valid. Silakan minta tautan baru.")
      );
      return;
    }

    if (verifying) return;

    setVerifying(true);
    setError(undefined);

    try {
      let session: Session | null = null;

      if (tokenHash) {
        const { data, error } = await recoverySupabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: "recovery",
        });
        if (error) throw error;
        session = data.session;
      } else if (accessToken && refreshToken) {
        const { data, error } = await recoverySupabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (error) throw error;
        session = data.session;
      } else if (authorizationCode) {
        const { data, error } =
          await recoverySupabase.auth.exchangeCodeForSession(authorizationCode);
        if (error) throw error;
        session = data.session;
      }

      if (!session) {
        throw new Error(
          t("Sesi pemulihan tidak berhasil dibuat.")
        );
      }

      setRecoveryReady(true);
      setInvalidToken(false);
      setError(undefined);

      // Jangan biarkan token rahasia tertinggal pada alamat browser.
      if (Platform.OS === "web" && typeof window !== "undefined") {
        const cleanUrl = new URL(window.location.href);
        [
          "token_hash", "type", "code", "access_token", "refresh_token",
          "error", "error_code", "error_description",
        ].forEach((key) => cleanUrl.searchParams.delete(key));
        cleanUrl.hash = "";
        window.history.replaceState(
          window.history.state,
          "",
          `${cleanUrl.pathname}${cleanUrl.search}`
        );
      } else {
        router.setParams({
          token_hash: undefined,
          type: undefined,
          code: undefined,
          error: undefined,
          error_code: undefined,
          error_description: undefined,
        });
      }
    } catch (e) {
      console.error(
        "VERIFY RESET LINK ERROR:",
        e
      );

      setInvalidToken(true);
      setRecoveryReady(false);

      setError(
        e instanceof Error
          ? e.message
          : t("Tautan tidak valid atau sudah digunakan.")
      );
    } finally {
      setVerifying(false);
    }
  };

  const onUpdatePassword = async () => {
    setError(undefined);

    if (!isPasswordValid) {
      setError(
        t("Kata sandi belum memenuhi semua persyaratan.")
      );
      return;
    }

    if (!isConfirmValid) {
      setError(
        t("Konfirmasi kata sandi tidak sesuai.")
      );
      return;
    }

    if (!recoveryReady) {
      setError(
        t("Sesi pemulihan tidak tersedia. Silakan minta tautan baru.")
      );
      return;
    }

    if (saving) return;

    setSaving(true);

    try {
      const { error: updateError } =
        await recoverySupabase.auth.updateUser({
          password,
        });

      if (updateError) throw updateError;

      await recoverySupabase.auth.signOut({
        scope: "local",
      });

      setPassword("");
      setConfirmPassword("");
      setSuccess(true);
    } catch (e) {
      console.error(
        "UPDATE PASSWORD ERROR:",
        e
      );

      setError(
        e instanceof Error
          ? e.message
          : t("Gagal memperbarui kata sandi.")
      );
    } finally {
      setSaving(false);
    }
  };

  const hasExpiredLink =
    Boolean(routeError) ||
    Boolean(errorCode) ||
    invalidToken;

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: authPadding,
            paddingVertical: 24,
            width: "100%",
            maxWidth: MAX_FORM_WIDTH,
            alignSelf: "center",
          }}
        >
        <Image
          className="mb-5 h-[85px] w-[94px] rounded-lg"
          source={require("@/assets/images/logo_uib.webp")}
          contentFit="contain"
        />

        <View className="mb-8 items-center">
          <Text className="font-poppins-bold text-3xl text-primary">
            UIBScholar
          </Text>

          <Text className="mt-1 font-poppins text-xs text-muted">
            {t("Pemulihan Akun")}
          </Text>
        </View>

        {verifying ? (
          <View className="w-full items-center">
            <ActivityIndicator
              size="large"
              color="#208AEF"
            />

            <Text className="mt-5 text-center font-poppins-medium text-sm text-primary">
              {t("Memverifikasi tautan pemulihan...")}
            </Text>
          </View>
        ) : success ? (
          <View className="w-full items-center">
            <Text className="mb-3 text-center font-poppins-medium text-lg text-black">
              {t("Kata Sandi Berhasil Diubah")}
            </Text>

            <Text className="mb-6 text-center font-poppins text-sm text-muted">
              {t(
                "Kata sandi akun kamu sudah berhasil diperbarui. Silakan masuk menggunakan kata sandi baru."
              )}
            </Text>

            <View className="w-full">
              <Button
                label={t("Kembali ke Halaman Masuk")}
                onPress={backToLogin}
              />
            </View>
          </View>
        ) : !recoveryReady ? (
          <View className="w-full items-center">
            <Text className="mb-3 text-center font-poppins-medium text-lg text-black">
              {hasExpiredLink
                ? t("Tautan Tidak Valid")
                : t("Verifikasi Pemulihan Akun")}
            </Text>

            <Text className="mb-6 text-center font-poppins text-xs text-muted">
              {hasExpiredLink
                ? t("Tautan reset sudah digunakan, tidak valid, atau kedaluwarsa. Silakan minta tautan baru.")
                : t("Tekan tombol di bawah untuk memverifikasi tautan dari email sebelum membuat kata sandi baru.")}
            </Text>

            {error && (
              <Text className="mb-4 text-center font-poppins text-xs text-red-500">
                {error}
              </Text>
            )}

            {hasRecoveryToken && !hasExpiredLink ? (
              <View className="w-full">
                <Button
                  label={t("Verifikasi Tautan")}
                  onPress={onVerifyResetLink}
                />
              </View>
            ) : (
              <View className="w-full">
                <Button
                  label={t("Minta Tautan Baru")}
                  onPress={backToLogin}
                />
              </View>
            )}
          </View>
        ) : (
          <View className="w-full">
            <Text className="mb-2 text-center font-poppins-medium text-lg text-black">
              {t("Buat Kata Sandi Baru")}
            </Text>

            <Text className="mb-6 text-center font-poppins text-xs text-muted">
              {t("Buat kata sandi baru yang kuat untuk akun UIBScholar kamu.")}
            </Text>

            <View className="gap-3">
              <Input
                placeholder={t("Kata sandi baru")}
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  setError(undefined);
                }}
                isPassword
                error={error}
              />

              <View className="ml-1 mt-1 gap-2">
                <Text className="mb-1 font-poppins-medium text-xs text-black">
                  {t("Persyaratan kata sandi:")}
                </Text>

                {passwordChecks.map((item, index) => (
                  <View
                    key={index}
                    className="flex-row items-center gap-2"
                  >
                    <Text
                      style={{
                        color: item.valid
                          ? "#16A34A"
                          : "#888888",
                      }}
                      className="font-poppins-medium text-xs"
                    >
                      {item.valid ? "✓" : "○"}
                    </Text>

                    <Text
                      style={{
                        color: item.valid
                          ? "#16A34A"
                          : "#888888",
                      }}
                      className="font-poppins text-xs"
                    >
                      {item.label}
                    </Text>
                  </View>
                ))}
              </View>

              {isPasswordValid && (
                <Text className="ml-1 font-poppins-medium text-xs text-green-600">
                  {t("Kata sandi memenuhi semua persyaratan.")}
                </Text>
              )}

              <Input
                placeholder={t("Konfirmasi kata sandi baru")}
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  setError(undefined);
                }}
                isPassword
              />

              {confirmPassword.length > 0 && (
                <Text
                  className="ml-1 font-poppins text-xs"
                  style={{
                    color: isConfirmValid
                      ? "#16A34A"
                      : "#DC2626",
                  }}
                >
                  {isConfirmValid
                    ? `✓ ${t("Kata sandi cocok.")}`
                    : `✕ ${t("Kata sandi belum cocok.")}`}
                </Text>
              )}
            </View>

            {error && (
              <Text className="mt-3 font-poppins text-xs text-red-500">
                {error}
              </Text>
            )}

            <View className="mt-6">
              <Button
                label={
                  saving
                    ? t("Menyimpan...")
                    : t("Simpan Kata Sandi Baru")
                }
                onPress={onUpdatePassword}
              />
            </View>
          </View>
        )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
