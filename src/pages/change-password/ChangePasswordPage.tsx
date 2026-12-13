import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import { useAuth } from "@/app/providers/AuthProvider";
import { ApiError } from "@/shared/lib/http";

export function ChangePasswordPage() {
  const { user, changePassword, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (user && !user.mustChangePassword) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!currentPassword || !newPassword || !confirmation) {
      setError("Semua kolom wajib diisi.");
      return;
    }
    if (newPassword.length < 12) {
      setError("Password baru harus memiliki minimal 12 karakter.");
      return;
    }
    if (newPassword === currentPassword) {
      setError("Password baru harus berbeda dari password sementara.");
      return;
    }
    if (newPassword !== confirmation) {
      setError("Konfirmasi password baru tidak sama.");
      return;
    }

    setIsSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword);
      navigate("/dashboard", { replace: true });
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Gagal mengganti password. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[linear-gradient(135deg,#081e14_0%,#123626_46%,#dbe6df_100%)] p-4">
      <section className="w-full max-w-lg rounded-[1.75rem] border border-white/12 bg-white p-8 text-forest-900 shadow-[0_24px_60px_rgba(13,36,24,0.2)]">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest-700">PPM KH2</p>
        <h1 className="mt-3 font-display text-3xl">Ganti password sementara</h1>
        <p className="mt-3 text-sm leading-6 text-forest-900/70">
          Akun {user?.username} memerlukan password baru sebelum membuka dashboard.
        </p>

        <form className="mt-7 grid gap-5" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-sm font-semibold">
            Password sementara
            <input
              className="rounded-xl border border-forest-900/20 px-4 py-3 font-normal outline-none focus:border-forest-600"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Password baru
            <input
              className="rounded-xl border border-forest-900/20 px-4 py-3 font-normal outline-none focus:border-forest-600"
              type="password"
              autoComplete="new-password"
              minLength={12}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold">
            Konfirmasi password baru
            <input
              className="rounded-xl border border-forest-900/20 px-4 py-3 font-normal outline-none focus:border-forest-600"
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              required
            />
          </label>
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          <button
            className="rounded-xl bg-forest-800 px-4 py-3 font-bold text-white disabled:opacity-60"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Menyimpan..." : "Simpan password baru"}
          </button>
        </form>

        <button
          className="mt-5 text-sm font-semibold text-forest-700 underline"
          type="button"
          onClick={() => { void logout(); }}
        >
          Keluar dari akun
        </button>
      </section>
    </main>
  );
}
