import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ageStatusLabels: Record<string, string> = {
  pending: "Pendente",
  verified: "Verificada",
  rejected: "Recusada",
  expired: "Expirada",
};

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) redirect("/entrar");

  const [{ data: profile }, { data: ageVerification }] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, plan, premium_until, is_admin")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("age_verifications")
      .select("status")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const displayName =
    profile?.display_name ??
    (typeof user.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name
      : null);
  const plan = profile?.plan === "premium" ? "Premium" : "Gratuito";
  const ageStatus = ageVerification?.status
    ? ageStatusLabels[ageVerification.status] ?? ageVerification.status
    : "Não iniciada";

  const rowStyle = {
    display: "flex",
    justifyContent: "space-between",
    gap: 16,
    padding: "12px 0",
    borderTop: "1px solid #29292f",
    fontSize: 14,
  } as const;

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <section style={{ width: "min(100%, 560px)", border: "1px solid #29292f", borderRadius: 18, padding: 28, background: "#111114" }}>
        <p style={{ color: "#d6a85f", letterSpacing: ".3em", fontWeight: 700, fontSize: 12 }}>NOIRX</p>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 30 }}>Sua conta</h1>
        <p style={{ color: "#a1a1aa", lineHeight: 1.6 }}>
          {displayName ? `Olá, ${displayName}. ` : ""}Sessão iniciada com:
        </p>
        <p style={{ overflowWrap: "anywhere" }}>{user.email}</p>

        <div style={{ marginTop: 18 }}>
          <div style={rowStyle}>
            <span style={{ color: "#a1a1aa" }}>Plano</span>
            <strong>{plan}</strong>
          </div>
          <div style={{ ...rowStyle, borderBottom: "1px solid #29292f" }}>
            <span style={{ color: "#a1a1aa" }}>Verificação de idade</span>
            <strong>{ageStatus}</strong>
          </div>
        </div>

        <div style={{ marginTop: 22, padding: 16, border: "1px solid #49402f", borderRadius: 12, color: "#d6a85f", lineHeight: 1.6 }}>
          Cadastro concluído. O catálogo permanece bloqueado até a etapa independente de verificação de idade ser configurada e aprovada.
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 22 }}>
          <a href="/catalogo" style={{ padding: "12px 20px", borderRadius: 999, background: "#d6a85f", color: "#09090b", fontWeight: 700, fontSize: 14 }}>Ver catálogo</a>
          {profile?.is_admin && (
            <a href="/admin" style={{ padding: "12px 20px", borderRadius: 999, border: "1px solid #d6a85f", color: "#d6a85f", fontWeight: 700, fontSize: 14 }}>Admin: enviar vídeo</a>
          )}
        </div>
        <form action={async () => {
          "use server";
          const serverSupabase = await createClient();
          await serverSupabase.auth.signOut();
          redirect("/entrar");
        }}>
          <button type="submit" style={{ marginTop: 24, padding: "12px 20px", borderRadius: 999, border: "1px solid #45454d", background: "transparent", color: "#f5f5f5" }}>Sair da conta</button>
        </form>
      </section>
    </main>
  );
}
