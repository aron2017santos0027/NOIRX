import Link from "next/link";

export default function HomePage() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "32px 20px" }}>
      <section style={{ width: "min(100%, 680px)", textAlign: "center" }}>
        <p style={{ color: "#d6a85f", letterSpacing: ".35em", fontSize: 12, fontWeight: 700 }}>NOIRX</p>
        <h1 style={{ fontFamily: "Manrope, sans-serif", fontSize: "clamp(2.4rem, 8vw, 4.5rem)", lineHeight: 1.05, margin: "18px 0" }}>
          Uma nova experiência de entretenimento.
        </h1>
        <p style={{ color: "#a1a1aa", lineHeight: 1.7, maxWidth: 520, margin: "0 auto 28px" }}>
          Plataforma em desenvolvimento. Acesso exclusivo para adultos, com conteúdo permitido,
          consentido e produzido com personagens fictícios claramente adultos.
        </p>
        <Link href="/entrar" style={{ display: "inline-block", border: "1px solid #d6a85f", borderRadius: 999, padding: "13px 22px", color: "#d6a85f", fontSize: 14, fontWeight: 600 }}>
          ENTRAR OU CRIAR CONTA
        </Link>
        <p style={{ color: "#71717a", fontSize: 12, marginTop: 18 }}>
          O acesso ao catálogo dependerá de verificação de idade.
        </p>
      </section>
    </main>
  );
}
