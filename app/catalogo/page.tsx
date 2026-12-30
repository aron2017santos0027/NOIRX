import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type EpisodeRow = {
  id: string;
  episode_number: number;
  title: string;
  synopsis: string | null;
  storage_path: string;
  is_free: boolean;
  published: boolean;
  content_series: { title: string; synopsis: string | null } | null;
};

export default async function CatalogPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) redirect("/entrar");

  const [{ data: profile }, { data: ageVerification }] = await Promise.all([
    supabase
      .from("profiles")
      .select("plan, premium_until, is_admin")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("age_verifications")
      .select("status, expires_at")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const isAdmin = profile?.is_admin === true;
  const ageVerified =
    ageVerification?.status === "verified" &&
    (!ageVerification.expires_at || new Date(ageVerification.expires_at) > new Date());

  const shell = (children: React.ReactNode) => (
    <main style={{ minHeight: "100vh", padding: "36px 18px" }}>
      <section style={{ width: "min(100%, 860px)", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
          <Link href="/" style={{ color: "#d6a85f", letterSpacing: ".3em", fontWeight: 700, fontSize: 13 }}>NOIRX</Link>
          <nav style={{ display: "flex", gap: 16, fontSize: 13 }}>
            {isAdmin && <Link href="/admin" style={{ color: "#d6a85f" }}>Admin</Link>}
            <Link href="/conta" style={{ color: "#a1a1aa" }}>Sua conta</Link>
          </nav>
        </div>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 34, margin: "22px 0 8px" }}>Catálogo</h1>
        {children}
      </section>
    </main>
  );

  if (!ageVerified && !isAdmin) {
    return shell(
      <div style={{ marginTop: 18, padding: 18, border: "1px solid #49402f", borderRadius: 12, color: "#d6a85f", lineHeight: 1.6 }}>
        O catálogo é liberado somente após a verificação de idade independente ser
        configurada e aprovada para a sua conta. A declaração 18+ do cadastro não
        substitui essa etapa.
      </div>
    );
  }

  const { data: episodes } = await supabase
    .from("episodes")
    .select("id, episode_number, title, synopsis, storage_path, is_free, published, content_series(title, synopsis)")
    .order("created_at", { ascending: false })
    .returns<EpisodeRow[]>();

  const visible = episodes ?? [];

  const withUrls = await Promise.all(
    visible.map(async (episode) => {
      const { data } = await supabase.storage
        .from("noirx-videos")
        .createSignedUrl(episode.storage_path, 60 * 60);
      return { ...episode, signedUrl: data?.signedUrl ?? null };
    })
  );

  if (withUrls.length === 0) {
    return shell(
      <p style={{ color: "#a1a1aa", lineHeight: 1.7, marginTop: 14 }}>
        Ainda não há episódios publicados.{" "}
        {isAdmin ? (
          <>Use a página <Link href="/admin" style={{ color: "#d6a85f" }}>Admin</Link> para enviar o primeiro vídeo.</>
        ) : (
          "Volte em breve."
        )}
      </p>
    );
  }

  return shell(
    <div style={{ display: "grid", gap: 22, marginTop: 20 }}>
      {withUrls.map((episode) => (
        <article key={episode.id} style={{ border: "1px solid #29292f", borderRadius: 16, padding: 18, background: "#111114" }}>
          <p style={{ color: "#d6a85f", fontSize: 12, letterSpacing: ".18em", fontWeight: 700, margin: 0 }}>
            {(episode.content_series?.title ?? "NOIRX").toUpperCase()} · EPISÓDIO {episode.episode_number}
            {episode.is_free ? " · GRATUITO" : " · PREMIUM"}
            {!episode.published ? " · NÃO PUBLICADO" : ""}
          </p>
          <h2 style={{ fontFamily: "Manrope, sans-serif", fontSize: 22, margin: "10px 0 6px" }}>{episode.title}</h2>
          {episode.synopsis && (
            <p style={{ color: "#a1a1aa", lineHeight: 1.6, margin: "0 0 14px" }}>{episode.synopsis}</p>
          )}
          {episode.signedUrl ? (
            <video
              controls
              preload="metadata"
              playsInline
              src={episode.signedUrl}
              style={{ width: "100%", borderRadius: 12, background: "#000" }}
            />
          ) : (
            <p style={{ color: "#fca5a5", fontSize: 13 }}>
              Não foi possível gerar o link de reprodução deste episódio.
            </p>
          )}
        </article>
      ))}
    </div>
  );
}
