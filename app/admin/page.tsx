"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { translateAuthError } from "@/lib/auth-errors";

const fieldStyle = {
  width: "100%",
  padding: "13px 14px",
  border: "1px solid #38383f",
  borderRadius: 10,
  background: "#101014",
  color: "#f5f5f5",
  outline: "2px solid transparent",
  outlineOffset: 2,
} as const;

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "serie";
}

type EpisodeItem = {
  id: string;
  episode_number: number;
  title: string;
  is_free: boolean;
  published: boolean;
  content_series: { title: string } | null;
};

export default function AdminPage() {
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [episodes, setEpisodes] = useState<EpisodeItem[]>([]);

  const [seriesTitle, setSeriesTitle] = useState("");
  const [seriesSynopsis, setSeriesSynopsis] = useState("");
  const [episodeNumber, setEpisodeNumber] = useState("1");
  const [episodeTitle, setEpisodeTitle] = useState("");
  const [episodeSynopsis, setEpisodeSynopsis] = useState("");
  const [isFree, setIsFree] = useState(false);
  const [published, setPublished] = useState(true);
  const [file, setFile] = useState<File | null>(null);

  async function loadEpisodes() {
    const supabase = createClient();
    const { data } = await supabase
      .from("episodes")
      .select("id, episode_number, title, is_free, published, content_series(title)")
      .order("created_at", { ascending: false })
      .returns<EpisodeItem[]>();
    setEpisodes(data ?? []);
  }

  useEffect(() => {
    (async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setChecking(false);
          return;
        }
        const { data: profile } = await supabase
          .from("profiles")
          .select("is_admin")
          .eq("id", user.id)
          .maybeSingle();
        const admin = profile?.is_admin === true;
        setIsAdmin(admin);
        if (admin) await loadEpisodes();
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!file) {
      setError("Selecione o arquivo de vídeo.");
      return;
    }
    if (!file.type.startsWith("video/")) {
      setError("O arquivo selecionado não parece ser um vídeo.");
      return;
    }
    const number = Number.parseInt(episodeNumber, 10);
    if (!Number.isInteger(number) || number <= 0) {
      setError("O número do episódio deve ser maior que zero.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const slug = slugify(seriesTitle);

      const { data: series, error: seriesError } = await supabase
        .from("content_series")
        .upsert(
          {
            slug,
            title: seriesTitle.trim(),
            synopsis: seriesSynopsis.trim() || null,
            published: true,
          },
          { onConflict: "slug" }
        )
        .select("id")
        .single();
      if (seriesError) throw seriesError;

      const extension = file.name.includes(".")
        ? file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4"
        : "mp4";
      const storagePath = `${slug}/ep-${number}-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("noirx-videos")
        .upload(storagePath, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;

      const { error: episodeError } = await supabase.from("episodes").insert({
        series_id: series.id,
        episode_number: number,
        title: episodeTitle.trim(),
        synopsis: episodeSynopsis.trim() || null,
        storage_path: storagePath,
        is_free: isFree,
        published,
      });
      if (episodeError) {
        // Best effort cleanup so a failed insert does not orphan the file.
        await supabase.storage.from("noirx-videos").remove([storagePath]);
        throw episodeError;
      }

      setMessage(
        published
          ? "Episódio enviado e publicado. Veja em Catálogo."
          : "Episódio enviado como rascunho (não publicado)."
      );
      setEpisodeTitle("");
      setEpisodeSynopsis("");
      setFile(null);
      await loadEpisodes();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? translateAuthError(submitError.message)
          : "Não foi possível enviar. Tente novamente."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", padding: "36px 18px" }}>
      <section style={{ width: "min(100%, 720px)", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
          <Link href="/" style={{ color: "#d6a85f", letterSpacing: ".3em", fontWeight: 700, fontSize: 13 }}>NOIRX</Link>
          <nav style={{ display: "flex", gap: 16, fontSize: 13 }}>
            <Link href="/catalogo" style={{ color: "#a1a1aa" }}>Catálogo</Link>
            <Link href="/conta" style={{ color: "#a1a1aa" }}>Sua conta</Link>
          </nav>
        </div>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: 34, margin: "22px 0 8px" }}>Admin</h1>

        {checking ? (
          <p style={{ color: "#a1a1aa" }}>Verificando acesso...</p>
        ) : !isAdmin ? (
          <p style={{ color: "#fca5a5", lineHeight: 1.6 }}>
            Esta área é restrita à administração da plataforma. Entre com uma conta
            administradora para enviar vídeos.
          </p>
        ) : (
          <>
            <p style={{ color: "#a1a1aa", lineHeight: 1.6, marginBottom: 24 }}>
              Envie um vídeo para o bucket privado e cadastre o episódio. Somente
              adultos verificados (e premium, nos episódios pagos) conseguem assistir.
            </p>

            <form onSubmit={handleSubmit} style={{ display: "grid", gap: 15 }}>
              <label style={{ display: "grid", gap: 7, color: "#d4d4d8", fontSize: 14 }}>
                Título da série
                <input required maxLength={120} value={seriesTitle} onChange={(e) => setSeriesTitle(e.target.value)} placeholder="Ex.: Noites de Neon" style={fieldStyle} />
              </label>
              <label style={{ display: "grid", gap: 7, color: "#d4d4d8", fontSize: 14 }}>
                Sinopse da série (opcional)
                <textarea maxLength={600} rows={3} value={seriesSynopsis} onChange={(e) => setSeriesSynopsis(e.target.value)} style={fieldStyle} />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: 12 }}>
                <label style={{ display: "grid", gap: 7, color: "#d4d4d8", fontSize: 14 }}>
                  Episódio nº
                  <input required type="number" min={1} value={episodeNumber} onChange={(e) => setEpisodeNumber(e.target.value)} style={fieldStyle} />
                </label>
                <label style={{ display: "grid", gap: 7, color: "#d4d4d8", fontSize: 14 }}>
                  Título do episódio
                  <input required maxLength={160} value={episodeTitle} onChange={(e) => setEpisodeTitle(e.target.value)} placeholder="Ex.: Primeiro encontro" style={fieldStyle} />
                </label>
              </div>
              <label style={{ display: "grid", gap: 7, color: "#d4d4d8", fontSize: 14 }}>
                Sinopse do episódio (opcional)
                <textarea maxLength={600} rows={3} value={episodeSynopsis} onChange={(e) => setEpisodeSynopsis(e.target.value)} style={fieldStyle} />
              </label>
              <label style={{ display: "grid", gap: 7, color: "#d4d4d8", fontSize: 14 }}>
                Arquivo de vídeo
                <input required type="file" accept="video/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} style={fieldStyle} />
              </label>

              <label style={{ display: "flex", gap: 10, alignItems: "center", color: "#d4d4d8", fontSize: 14 }}>
                <input type="checkbox" checked={isFree} onChange={(e) => setIsFree(e.target.checked)} style={{ accentColor: "#d6a85f" }} />
                Episódio gratuito (sem premium, ainda exige verificação de idade)
              </label>
              <label style={{ display: "flex", gap: 10, alignItems: "center", color: "#d4d4d8", fontSize: 14 }}>
                <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} style={{ accentColor: "#d6a85f" }} />
                Publicar imediatamente
              </label>

              {error && <p role="alert" style={{ color: "#fca5a5", fontSize: 13, lineHeight: 1.5, margin: 0 }}>{error}</p>}
              {message && <p role="status" style={{ color: "#86efac", fontSize: 13, lineHeight: 1.5, margin: 0 }}>{message}</p>}

              <button type="submit" disabled={busy} style={{ padding: 15, border: 0, borderRadius: 999, background: busy ? "#80643a" : "#d6a85f", color: "#09090b", fontWeight: 800, cursor: busy ? "wait" : "pointer" }}>
                {busy ? "Enviando..." : "Enviar episódio"}
              </button>
            </form>

            <h2 style={{ fontFamily: "Manrope, sans-serif", fontSize: 22, margin: "34px 0 12px" }}>
              Episódios cadastrados
            </h2>
            {episodes.length === 0 ? (
              <p style={{ color: "#a1a1aa" }}>Nenhum episódio ainda.</p>
            ) : (
              <ul style={{ display: "grid", gap: 10, padding: 0, listStyle: "none" }}>
                {episodes.map((episode) => (
                  <li key={episode.id} style={{ border: "1px solid #29292f", borderRadius: 12, padding: "12px 14px", background: "#111114", fontSize: 14 }}>
                    <strong>{episode.content_series?.title ?? "Série"}</strong> · Ep. {episode.episode_number} — {episode.title}
                    <span style={{ color: "#a1a1aa" }}>
                      {" "}({episode.is_free ? "gratuito" : "premium"}, {episode.published ? "publicado" : "rascunho"})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </main>
  );
}
