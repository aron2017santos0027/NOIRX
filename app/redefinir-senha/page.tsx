"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { translateAuthError } from "@/lib/auth-errors";

const fieldStyle = {
  width: "100%",
  padding: "14px 15px",
  border: "1px solid #38383f",
  borderRadius: 10,
  background: "#101014",
  color: "#f5f5f5",
  outline: "2px solid transparent",
  outlineOffset: 2,
} as const;

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("A senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirmation) {
      setError("As senhas não coincidem. Confira e tente novamente.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError("Este link de recuperação expirou ou já foi usado. Peça um novo em \"Esqueci minha senha\".");
        return;
      }
      const { error: authError } = await supabase.auth.updateUser({ password });
      if (authError) throw authError;
      router.push("/conta");
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? translateAuthError(submitError.message)
          : "Não foi possível concluir. Tente novamente."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "36px 18px" }}>
      <section style={{ width: "min(100%, 460px)" }}>
        <Link href="/" style={{ color: "#d6a85f", letterSpacing: ".3em", fontWeight: 700, fontSize: 13 }}>NOIRX</Link>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 34, margin: "22px 0 8px" }}>
          Nova senha
        </h1>
        <p style={{ color: "#a1a1aa", lineHeight: 1.6, marginBottom: 26 }}>
          Escolha uma nova senha para a sua conta.
        </p>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 15 }}>
          <label style={{ display: "grid", gap: 7, color: "#d4d4d8", fontSize: 14 }}>
            Nova senha
            <input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo de 8 caracteres" style={fieldStyle} />
          </label>
          <label style={{ display: "grid", gap: 7, color: "#d4d4d8", fontSize: 14 }}>
            Confirmar nova senha
            <input required type="password" minLength={8} autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder="Repita a nova senha" style={fieldStyle} />
          </label>

          {error && <p role="alert" style={{ color: "#fca5a5", fontSize: 13, lineHeight: 1.5, margin: 0 }}>{error}</p>}

          <button type="submit" disabled={busy} style={{ marginTop: 5, padding: 15, border: 0, borderRadius: 999, background: busy ? "#80643a" : "#d6a85f", color: "#09090b", fontWeight: 800, cursor: busy ? "wait" : "pointer" }}>
            {busy ? "Aguarde..." : "Salvar nova senha"}
          </button>
        </form>
      </section>
    </main>
  );
}
