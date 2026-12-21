import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@finova/shared";

export default function App() {
  return (
    <main className="shell">
      <nav className="topbar" aria-label="Navegación principal">
        <a className="brand" href="/"><span className="brand-mark">F</span> FINOVA</a>
        <span className="environment">PLATAFORMA EN CONSTRUCCIÓN</span>
      </nav>
      <section className="hero">
        <div className="eyebrow"><span className="status-dot" /> TU PANORAMA FINANCIERO, MÁS CLARO</div>
        <h1>{PRODUCT_NAME}<br /><span>finanzas con perspectiva.</span></h1>
        <p className="tagline">{PRODUCT_TAGLINE}</p>
        <div className="intro-card">
          <div className="intro-icon">↗</div>
          <div><h2>Estamos construyendo algo mejor.</h2><p>Un espacio para organizar tus finanzas personales y familiares, comprender tus hábitos y tomar decisiones con información clara.</p></div>
        </div>
        <div className="feature-grid">
          <article><span>01 / ORGANIZA</span><h3>Todo en contexto</h3><p>Ingresos, gastos, cuentas y presupuestos en un solo lugar.</p></article>
          <article><span>02 / COMPRENDE</span><h3>Datos que orientan</h3><p>Reportes y tendencias calculados con criterios transparentes.</p></article>
          <article><span>03 / ANTICIPA</span><h3>Alertas útiles</h3><p>Señales oportunas para seguir tus presupuestos y patrones.</p></article>
        </div>
      </section>
      <footer><span>FINOVA · Versión inicial 0.1.0</span><span>Construido con React + TypeScript</span></footer>
    </main>
  );
}
