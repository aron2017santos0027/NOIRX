"use client";

import Link from "next/link";
import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { translateAuthError } from "@/lib/auth-errors";

type Mode = "login" | "signup" | "recover";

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

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(
    searchParams.get("erro") === "confirmacao"
      ? "O link de confirmação não funcionou ou expirou. Se você já confirmou o e-mail, entre com sua senha abaixo. Se não, peça um novo link de confirmação."
      : ""
  );

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setError("");
    setMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (mode === "signup" && !adultConfirmed) {
      setError("Confirme que você tem 18 anos ou mais para criar uma conta.");
      return;
    }
    if (mode !== "recover" && password.length < 8) {
      setError("A senha deve ter pelo menos 8 caracteres.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/conta`,
            data: {
              display_name: name.trim(),
              self_attested_18_plus: true,
            },
          },
        });
        if (authError) throw authError;
        if (data.session) {
          router.push("/conta");
          router.refresh();
        } else {
          setMessage("Cadastro iniciado. Confira seu e-mail e confirme o endereço para ativar a conta. A confirmação de 18+ não substitui a verificação de idade necessária para liberar o catálogo.");
        }
      } else if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        router.push("/conta");
        router.refresh();
      } else {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/auth/callback?next=/redefinir-senha`,
          }
        );
        if (authError) throw authError;
        setMessage("Se este e-mail tiver uma conta, enviamos um link para redefinir a senha. Confira sua caixa de entrada e o spam.");
      }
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

  async function handleResendConfirmation() {
    setError("");
    setMessage("");
    if (!email.trim()) {
      setError("Preencha seu e-mail acima para reenviarmos o link de confirmação.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/conta`,
        },
      });
      if (authError) throw authError;
      setMessage("Enviamos um novo link de confirmação para o seu e-mail. Confira a caixa de entrada e o spam.");
    } catch (resendError) {
      setError(
        resendError instanceof Error
          ? translateAuthError(resendError.message)
          : "Não foi possível reenviar. Tente novamente."
      );
    } finally {
      setBusy(false);
    }
  }

  const headings: Record<Mode, { title: string; subtitle: string; submit: string }> = {
    signup: {
      title: "Crie sua conta",
      subtitle: "Cadastre-se para acompanhar a evolução da plataforma.",
      submit: "Criar conta",
    },
    login: {
      title: "Bem-vindo de volta",
      subtitle: "Entre com o e-mail e a senha cadastrados.",
      submit: "Entrar",
    },
    recover: {
      title: "Recuperar senha",
      subtitle: "Informe seu e-mail e enviaremos um link para criar uma nova senha.",
      submit: "Enviar link de recuperação",
    },
  };

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "36px 18px" }}>
      <section style={{ width: "min(100%, 460px)" }}>
        <Link href="/" style={{ color: "#d6a85f", letterSpacing: ".3em", fontWeight: 700, fontSize: 13 }}>NOIRX</Link>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 34, margin: "22px 0 8px" }}>
          {headings[mode].title}
        </h1>
        <p style={{ color: "#a1a1aa", lineHeight: 1.6, marginBottom: 26 }}>
          {headings[mode].subtitle}
        </p>

        <div style={{ display: "flex", gap: 8, padding: 5, border: "1px solid #29292f", borderRadius: 12, marginBottom: 22 }}>
          <button type="button" onClick={() => switchMode("signup")} style={{ flex: 1, padding: 11, border: 0, borderRadius: 8, color: mode === "signup" ? "#09090b" : "#a1a1aa", background: mode === "signup" ? "#d6a85f" : "transparent", fontWeight: 700 }}>Criar conta</button>
          <button type="button" onClick={() => switchMode("login")} style={{ flex: 1, padding: 11, border: 0, borderRadius: 8, color: mode === "login" ? "#09090b" : "#a1a1aa", background: mode === "login" ? "#d6a85f" : "transparent", fontWeight: 700 }}>Entrar</button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 15 }}>
          {mode === "signup" && (
            <label style={{ display: "grid", gap: 7, color: "#d4d4d8", fontSize: 14 }}>
              Nome de exibição
              <input required maxLength={60} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Como devemos chamar você?" style={fieldStyle} />
            </label>
          )}
          <label style={{ display: "grid", gap: 7, color: "#d4d4d8", fontSize: 14 }}>
            E-mail
            <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@email.com" style={fieldStyle} />
          </label>
          {mode !== "recover" && (
            <label style={{ display: "grid", gap: 7, color: "#d4d4d8", fontSize: 14 }}>
              Senha
              <input required type="password" minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo de 8 caracteres" style={fieldStyle} />
            </label>
          )}

          {mode === "signup" && (
            <label style={{ display: "flex", alignItems: "flex-start", gap: 10, color: "#a1a1aa", fontSize: 13, lineHeight: 1.5 }}>
              <input type="checkbox" checked={adultConfirmed} onChange={(event) => setAdultConfirmed(event.target.checked)} style={{ marginTop: 3, accentColor: "#d6a85f" }} />
              Declaro que tenho 18 anos ou mais. Entendo que esta declaração não substitui a verificação de idade exigida antes de acessar o catálogo.
            </label>
          )}

          {error && <p role="alert" style={{ color: "#fca5a5", fontSize: 13, lineHeight: 1.5, margin: 0 }}>{error}</p>}
          {message && <p role="status" style={{ color: "#86efac", fontSize: 13, lineHeight: 1.5, margin: 0 }}>{message}</p>}

          <button type="submit" disabled={busy} style={{ marginTop: 5, padding: 15, border: 0, borderRadius: 999, background: busy ? "#80643a" : "#d6a85f", color: "#09090b", fontWeight: 800, cursor: busy ? "wait" : "pointer" }}>
            {busy ? "Aguarde..." : headings[mode].submit}
          </button>
        </form>

        <div style={{ display: "grid", gap: 8, marginTop: 18, fontSize: 13 }}>
          {mode === "login" && (
            <button type="button" onClick={() => switchMode("recover")} style={{ padding: 0, border: 0, background: "transparent", color: "#d6a85f", textAlign: "left", cursor: "pointer" }}>
              Esqueci minha senha
            </button>
          )}
          {mode === "recover" && (
            <button type="button" onClick={() => switchMode("login")} style={{ padding: 0, border: 0, background: "transparent", color: "#d6a85f", textAlign: "left", cursor: "pointer" }}>
              Voltar para entrar
            </button>
          )}
          {mode !== "recover" && (
            <button type="button" onClick={handleResendConfirmation} disabled={busy} style={{ padding: 0, border: 0, background: "transparent", color: "#a1a1aa", textAlign: "left", cursor: "pointer" }}>
              Não recebeu o e-mail de confirmação? Reenviar link
            </button>
          )}
        </div>

        <p style={{ color: "#71717a", fontSize: 12, lineHeight: 1.6, marginTop: 22 }}>
          O cadastro não libera automaticamente o conteúdo. O catálogo continuará bloqueado até a implementação e aprovação de uma verificação de idade apropriada.
        </p>
      </section>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  );
}
