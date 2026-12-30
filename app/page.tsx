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
        <span style={{ display: "inline-block", border: "1px solid #45454d", borderRadius: 999, padding: "10px 16px", color: "#d6a85f", fontSize: 13 }}>
          ACESSO 18+ · EM BREVE
        </span>
      </section>
    </main>
  );
}
