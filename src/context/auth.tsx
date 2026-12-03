import { tr } from "@/src/context/language";
import { supabase } from "@/src/lib/supabase";
import type { Role, User } from "@/src/types/user";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Session } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";

// Parameter role sementara tetap diterima agar layar Login/Register lama
// tetap kompatibel selama keduanya belum diganti pada tahap berikutnya.
// Nilainya tidak pernah dipakai untuk memutuskan hak akses.
type LoginInput = {
  identifier: string;
  password: string;
  role?: Role;
};

type RegisterInput = LoginInput & {
  name: string;
  email: string;
};

type LoginResultError = Error & {
  code?: string;
  retryAfter?: number;
  remainingAttempts?: number;
};

type AuthUser = User & {
  isAdmin?: boolean;
  emailVerified?: boolean;
};

type AuthValue = {
  user: AuthUser | null;
  loading: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  updateProfile: (
    patch: Partial<Pick<User, "name" | "email" | "studyProgram" | "scholarId">>
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshApproval: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

function roleFromDb(value: string | null): Role {
  switch (value?.trim().toLowerCase()) {
    case "dosen": return "Dosen";
    case "mahasiswa": return "Mahasiswa";
    case "alumni": return "Alumni";
    default: return "Umum";
  }
}

// Baca role, verifikasi email, dan persetujuan dari sumber tepercaya.
// Kolom role_assigned_at dan legacy_approval_at memerlukan migrasi
// database khusus approval. Jangan deploy sebelum migrasi siap.
async function loadProfile(session: Session): Promise<AuthUser | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "full_name,email,identifier,role,approval_status,role_assigned_at,legacy_approval_at,study_program_id,study_programs(name)"
    )
    .eq("id", session.user.id)
    .maybeSingle();

  if (error) {
    console.error("LOAD PROFILE ERROR:", error);
    return null;
  }
  if (!data) return null;

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) console.warn("VERIFY EMAIL STATUS ERROR:", authError);
  const verifiedUser = authData.user?.id === session.user.id
    ? authData.user
    : session.user;
  const emailVerified = Boolean(
    verifiedUser.email_confirmed_at || verifiedUser.confirmed_at
  );

  const rawRole = String(data.role ?? "").trim().toLowerCase();
  const isAdmin = rawRole === "admin";
  // Akun historis approved tetap dihormati jika sudah ditandai migrasi.
  // Akun baru wajib memiliki role_assigned_at dan email terverifikasi.
  const approved = isAdmin || (
    data.approval_status === "approved" && (
      Boolean(data.legacy_approval_at) ||
      (Boolean(data.role_assigned_at) && emailVerified)
    )
  );

  const program = data.study_programs as unknown as { name: string } | null;
  let scholarId = typeof session.user.user_metadata?.scholar_id === "string"
    ? session.user.user_metadata.scholar_id
    : undefined;

  // Pertahankan sumber Scholar ID seperti pada proyek asli.
  try {
    const { data: extra, error: extraError } = await supabase
      .from("profiles")
      .select("scholar_id")
      .eq("id", session.user.id)
      .maybeSingle();
    if (!extraError && typeof extra?.scholar_id === "string") {
      scholarId = extra.scholar_id;
    }
  } catch {
    // Kolom scholar_id dapat belum tersedia di database tertentu.
  }

  if (!scholarId) {
    try {
      scholarId = (await AsyncStorage.getItem(
        `uibscholar-scholar-id:${session.user.id}`
      )) || undefined;
    } catch {
      // Data profil tetap dapat dimuat tanpa penyimpanan lokal.
    }
  }

  return {
    name: data.full_name ?? "",
    role: roleFromDb(data.role),
    isAdmin,
    identifier: data.identifier ?? data.email ?? session.user.email ?? "",
    email: data.email ?? session.user.email ?? "",
    studyProgram: program?.name ?? "",
    scholarId: scholarId || undefined,
    approvalStatus: approved
      ? "approved"
      : data.approval_status === "rejected"
        ? "rejected"
        : "pending",
    emailVerified,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const lastAccessRef = useRef<string | null>(null);

  const navigateByApproval = useCallback((profile: AuthUser) => {
    if (profile.isAdmin) {
      router.replace("/admin");
    } else if (profile.approvalStatus === "approved") {
      router.replace("/home");
    } else {
      router.replace("/approval");
    }
  }, []);

  const applyProfile = useCallback((id: string, profile: AuthUser | null,
    redirectIfChanged = false) => {
    const nextAccess = profile
      ? `${id}:${profile.isAdmin ? "admin" : profile.approvalStatus}`
      : null;
    const previousAccess = lastAccessRef.current;
    lastAccessRef.current = nextAccess;
    setAuthUserId(id);
    setUser(profile);

    // Navigasi hanya saat approval berubah, bukan setiap 30 detik.
    if (redirectIfChanged && previousAccess && nextAccess &&
        previousAccess !== nextAccess && profile) {
      navigateByApproval(profile);
    }
  }, [navigateByApproval]);

  const refreshApproval = useCallback(async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;

    if (!data.session) {
      lastAccessRef.current = null;
      setAuthUserId(null);
      setUser(null);
      return;
    }

    const profile = await loadProfile(data.session);
    applyProfile(data.session.user.id, profile, true);
  }, [applyProfile]);

  // Pulihkan session tanpa mengubah halaman lain.
  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (!mounted) return;
        if (!data.session) {
          lastAccessRef.current = null;
          setAuthUserId(null);
          setUser(null);
        } else {
          const profile = await loadProfile(data.session);
          if (mounted) applyProfile(data.session.user.id, profile);
        }
      } catch (error) {
        console.error("SESSION INITIALIZATION ERROR:", error);
        if (mounted) {
          setUser(null);
          setAuthUserId(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    void initialize();
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        // Hindari query Supabase di dalam callback auth secara langsung.
        setTimeout(() => {
          void (async () => {
            if (!mounted) return;
            if (!session) {
              lastAccessRef.current = null;
              setUser(null);
              setAuthUserId(null);
              setLoading(false);
              return;
            }
            try {
              const profile = await loadProfile(session);
              if (mounted) applyProfile(session.user.id, profile);
            } catch (error) {
              console.error("AUTH PROFILE ERROR:", error);
              if (mounted) setUser(null);
            } finally {
              if (mounted) setLoading(false);
            }
          })();
        }, 0);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [applyProfile]);

  // Perubahan role dan approval dibaca ulang dari database secara realtime.
  useEffect(() => {
    if (!authUserId || user?.isAdmin) return;
    let active = true;
    const sync = async () => {
      if (!active) return;
      try {
        await refreshApproval();
      } catch (error) {
        console.error("APPROVAL SYNC ERROR:", error);
      }
    };

    const channel = supabase
      .channel(`user-approval-${authUserId}`)
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "profiles",
        filter: `id=eq.${authUserId}`,
      }, () => { void sync(); })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void sync();
      });

    // Cadangan saat realtime terputus atau aplikasi kembali aktif.
    const timer = setInterval(() => { void sync(); }, 30000);
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") void sync();
    });

    return () => {
      active = false;
      clearInterval(timer);
      appState.remove();
      void supabase.removeChannel(channel);
    };
  }, [authUserId, user?.isAdmin, refreshApproval]);

  // Login terpadu. Parameter role dari layar lama sengaja diabaikan.
  const login: AuthValue["login"] = async ({ identifier, password }) => {
    const username = identifier.trim();
    if (!username || !password) {
      throw new Error(tr("Periksa identitas dan kata sandi."));
    }

    const { data, error } = await supabase.functions.invoke(
      "login-with-lock",
      {
        body: { action: "login", identifier: username, password },
      }
    );

    if (error) {
      console.error("LOGIN FUNCTION ERROR:", error);
      throw new Error(tr("Layanan masuk tidak dapat dihubungi. Silakan coba kembali."));
    }
    if (!data?.ok) {
      const err = new Error(
        data?.message ?? tr("Gagal masuk. Periksa kembali data kamu.")
      ) as LoginResultError;
      err.code = data?.code;
      err.retryAfter = Number(data?.retryAfter ?? 0);
      err.remainingAttempts = Number(data?.remainingAttempts ?? 0);
      throw err;
    }
    if (!data.access_token || !data.refresh_token) {
      throw new Error(tr("Sesi masuk tidak berhasil diterima."));
    }

    const { data: result, error: sessionError } = await supabase.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    });
    if (sessionError) throw sessionError;
    if (!result.session) throw new Error(tr("Sesi masuk tidak ditemukan."));

    const profile = await loadProfile(result.session);
    if (!profile) {
      await supabase.auth.signOut();
      throw new Error(tr("Profil tidak ditemukan. Silakan hubungi administrator."));
    }

    applyProfile(result.session.user.id, profile);
    navigateByApproval(profile);
  };

  // Registrasi tidak lagi meminta role. Database menempatkan user baru
  // sebagai pending sampai admin menentukan role dan menyetujui.
  const register: AuthValue["register"] = async ({
    identifier, password, name, email,
  }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedIdentifier = identifier.trim();

    if (!name.trim()) throw new Error(tr("Nama lengkap wajib diisi."));
    if (!normalizedEmail) throw new Error(tr("Email wajib diisi."));
    if (normalizedIdentifier && !/^(\d{7}|\d{10})$/.test(normalizedIdentifier)) {
      throw new Error(tr("NPM harus 7 digit atau NIDN harus 10 digit."));
    }
    if (password.length < 8) {
      throw new Error(tr("Kata sandi minimal 8 karakter."));
    }

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        emailRedirectTo: Linking.createURL("auth/callback"),
        data: {
          full_name: name.trim(),
          role: "umum", // Nilai teknis untuk kompatibilitas trigger lama.
          identifier: normalizedIdentifier || null,
        },
      },
    });

    if (error) {
      if (/already registered/i.test(error.message)) {
        throw new Error(tr("Email sudah terdaftar."));
      }
      throw error;
    }

    // Halaman Register tetap mengarahkan ke verifikasi email.
    if (data.session) {
      const profile = await loadProfile(data.session);
      applyProfile(data.session.user.id, profile);
    }
  };

  // Tetap mempertahankan fitur edit profil dari file asli.
  const updateProfile: AuthValue["updateProfile"] = async (patch) => {
    if (!user) return;
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) throw new Error(tr("Sesi masuk tidak ditemukan."));

    const updates: Record<string, unknown> = {};
    if (patch.name !== undefined) updates.full_name = patch.name;
    if (patch.email !== undefined) updates.email = patch.email;

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", authData.user.id);
      if (error) throw error;
    }

    if (patch.scholarId !== undefined) {
      const cleanedScholarId = patch.scholarId.trim();
      await AsyncStorage.setItem(
        `uibscholar-scholar-id:${authData.user.id}`,
        cleanedScholarId
      ).catch(() => {});

      await supabase.auth.updateUser({
        data: { scholar_id: cleanedScholarId || null },
      }).catch(() => {});

      try {
        await supabase.from("profiles")
          .update({ scholar_id: cleanedScholarId || null })
          .eq("id", authData.user.id);
      } catch {
        // Abaikan jika kolom opsional belum tersedia.
      }
    }

    setUser({
      ...user,
      ...patch,
      scholarId: patch.scholarId !== undefined
        ? patch.scholarId.trim() || undefined
        : user.scholarId,
    });
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    lastAccessRef.current = null;
    setUser(null);
    setAuthUserId(null);
  };

  return (
    <AuthContext.Provider value={{
      user, loading, login, register, updateProfile, logout, refreshApproval,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth harus dipakai di dalam AuthProvider");
  return context;
}
