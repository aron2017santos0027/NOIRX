import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) redirect("/entrar");

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <section style={{ width: "min(100%, 560px)", border: "1px solid #29292f", borderRadius: 18, padding: 28, background: "#111114" }}>
        <p style={{ color: "#d6a85f", letterSpacing: ".3em", fontWeight: 700, fontSize: 12 }}>NOIRX</p>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 30 }}>Sua conta</h1>
        <p style={{ color: "#a1a1aa", lineHeight: 1.6 }}>Sessão iniciada com:</p>
        <p style={{ overflowWrap: "anywhere" }}>{user.email}</p>
        <div style={{ marginTop: 22, padding: 16, border: "1px solid #49402f", borderRadius: 12, color: "#d6a85f", lineHeight: 1.6 }}>
          Cadastro concluído. O catálogo permanece bloqueado até a etapa independente de verificação de idade ser configurada e aprovada.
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
