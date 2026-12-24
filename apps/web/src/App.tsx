import { FormEvent, useCallback, useEffect, useState } from "react";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@finova/shared";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3000/api").replace(/\/$/, "");

type User = { id: string; email: string; displayName: string };
type FinanceSpace = { id: string; name: string; type: "PERSONAL" | "FAMILY"; defaultCurrency: string };
type Recommendation = {
  code: string; priority: "high" | "medium" | "info"; title: string; message: string;
  difference?: string; available?: string; categoryName?: string; amount?: string;
  sharePercent?: string; spent?: string; limit?: string; percentageUsed?: string;
};
type RecommendationResponse = {
  currency: string; period: { from: string; to: string; days: number };
  generatedAt: string; recommendations: Recommendation[];
};

function money(value?: string, currency = "COP") {
  if (!value) return "—";
  return new Intl.NumberFormat("es-CO", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(value));
}

export default function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem("finova_token") ?? "");
  const [user, setUser] = useState<User | null>(null);
  const [spaces, setSpaces] = useState<FinanceSpace[]>([]);
  const [selectedSpace, setSelectedSpace] = useState("");
  const [recommendations, setRecommendations] = useState<RecommendationResponse | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const request = useCallback(async (path: string, options: RequestInit = {}, authToken = token) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...options.headers,
      },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message ?? "No fue posible completar la solicitud.");
    return payload;
  }, [token]);

  const loadWorkspace = useCallback(async (authToken: string) => {
    const [profile, list] = await Promise.all([
      request("/auth/me", {}, authToken),
      request("/spaces", {}, authToken),
    ]);
    setUser(profile);
    setSpaces(list);
    if (list.length) setSelectedSpace((current) => list.some((space: FinanceSpace) => space.id === current) ? current : list[0].id);
  }, [request]);

  useEffect(() => {
    if (!token) return;
    loadWorkspace(token).catch((err: Error) => {
      setError(err.message);
      sessionStorage.removeItem("finova_token");
      setToken("");
    });
  }, [token, loadWorkspace]);

  useEffect(() => {
    if (!token || !selectedSpace) return;
    setRecommendations(null);
    request(`/spaces/${selectedSpace}/recommendations`)
      .then(setRecommendations)
      .catch((err: Error) => setError(err.message));
  }, [token, selectedSpace, request]);

  async function submitAuth(event: FormEvent) {
    event.preventDefault();
    setLoading(true); setError(""); setNotice("");
    try {
      const payload = await request(`/auth/${mode === "register" ? "register" : "login"}`, {
        method: "POST",
        body: JSON.stringify(mode === "register" ? { email, password, displayName } : { email, password }),
      }, "");
      sessionStorage.setItem("finova_token", payload.accessToken);
      setToken(payload.accessToken);
      setNotice(mode === "register" ? "Tu espacio personal está listo." : "Sesión iniciada correctamente.");
      setPassword("");
    } catch (err) { setError(err instanceof Error ? err.message : "Error de conexión."); }
    finally { setLoading(false); }
  }

  function logout() {
    sessionStorage.removeItem("finova_token");
    setToken(""); setUser(null); setSpaces([]); setSelectedSpace(""); setRecommendations(null);
    setNotice("Sesión cerrada.");
  }

  const activeSpace = spaces.find((space) => space.id === selectedSpace);

  return (
    <main className="shell">
      <nav className="topbar" aria-label="Navegación principal">
        <a className="brand" href="/"><span className="brand-mark">F</span> FINOVA</a>
        <div className="nav-actions">
          <span className="environment">{token ? "ESPACIO FINANCIERO" : "GESTIÓN INTELIGENTE"}</span>
          {token && <button className="text-button" onClick={logout}>Cerrar sesión</button>}
        </div>
      </nav>

      {!token ? (
        <section className="hero">
          <div className="eyebrow"><span className="status-dot" /> TU PANORAMA FINANCIERO, MÁS CLARO</div>
          <h1>{PRODUCT_NAME}<br /><span>finanzas con perspectiva.</span></h1>
          <p className="tagline">{PRODUCT_TAGLINE}</p>
          <div className="auth-layout">
            <div className="auth-copy">
              <h2>Organiza. Comprende. Anticipa.</h2>
              <p>Administra tus cuentas, registra movimientos y recibe recomendaciones basadas en tus propios datos.</p>
              <ul><li>Finanzas personales y familiares</li><li>Presupuestos, reportes y alertas</li><li>Recomendaciones transparentes</li></ul>
            </div>
            <form className="auth-card" onSubmit={submitAuth}>
              <div className="auth-tabs">
                <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Iniciar sesión</button>
                <button type="button" className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>Crear cuenta</button>
              </div>
              <h2>{mode === "login" ? "Qué bueno tenerte aquí." : "Comienza con FINOVA."}</h2>
              {mode === "register" && <label>Nombre completo<input required minLength={2} maxLength={100} value={displayName} onChange={(e) => setDisplayName(e.target.value)} autoComplete="name" /></label>}
              <label>Correo electrónico<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
              <label>Contraseña<input required type="password" minLength={mode === "register" ? 12 : 1} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "register" ? "new-password" : "current-password"} />{mode === "register" && <small>Usa al menos 12 caracteres.</small>}</label>
              <button className="primary-button" disabled={loading}>{loading ? "Procesando…" : mode === "login" ? "Entrar a mi espacio" : "Crear mi espacio"}</button>
              <p className="form-note">Tus datos financieros se consultan mediante una sesión autenticada.</p>
            </form>
          </div>
        </section>
      ) : (
        <section className="dashboard">
          <div className="dashboard-heading">
            <div><div className="eyebrow"><span className="status-dot" /> TU RESUMEN INTELIGENTE</div><h1>Hola, <span>{user?.displayName?.split(" ")[0] ?? "de nuevo"}.</span></h1><p className="tagline">Una lectura clara de tus últimos 30 días.</p></div>
            {spaces.length > 0 && <label className="space-picker">Espacio financiero<select value={selectedSpace} onChange={(e) => setSelectedSpace(e.target.value)}>{spaces.map((space) => <option key={space.id} value={space.id}>{space.name} · {space.type === "FAMILY" ? "Familiar" : "Personal"}</option>)}</select></label>}
          </div>
          {activeSpace && <div className="summary-strip"><span>{activeSpace.name}</span><span>Moneda base · {activeSpace.defaultCurrency}</span><span>Periodo · {recommendations?.period.from ?? "—"} a {recommendations?.period.to ?? "—"}</span></div>}
          <div className="section-heading"><div><span className="section-kicker">ANÁLISIS AUTOMÁTICO</span><h2>Recomendaciones financieras</h2></div><span className="live-label">● Actualizado con tus registros</span></div>
          {!recommendations ? <div className="empty-state">Cargando tu análisis financiero…</div> : recommendations.recommendations.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">✦</div><h3>Todo tranquilo por ahora</h3><p>No encontramos señales que requieran atención en este periodo. Registra tus movimientos para mantener el análisis actualizado.</p></div>
          ) : <div className="recommendation-grid">{recommendations.recommendations.map((item) => (
            <article className={`recommendation-card priority-${item.priority}`} key={item.code + (item.categoryName ?? item.title)}>
              <div className="card-meta"><span>{item.priority === "high" ? "ATENCIÓN" : item.priority === "medium" ? "SEGUIMIENTO" : "OPORTUNIDAD"}</span><span>{item.code.replaceAll("_", " ")}</span></div>
              <h3>{item.title}</h3><p>{item.message}</p>
              <div className="metric-row">
                {item.difference && <div><small>Diferencia</small><strong>{money(item.difference, recommendations.currency)}</strong></div>}
                {item.available && <div><small>Disponible registrado</small><strong>{money(item.available, recommendations.currency)}</strong></div>}
                {item.categoryName && <div><small>{item.categoryName} · participación</small><strong>{item.sharePercent}%</strong></div>}
                {item.percentageUsed && <div><small>Uso del presupuesto</small><strong>{item.percentageUsed}%</strong></div>}
                {item.spent && <div><small>Gastado / límite</small><strong>{money(item.spent, recommendations.currency)} / {money(item.limit, recommendations.currency)}</strong></div>}
              </div>
            </article>
          ))}</div>}
          <p className="methodology">Análisis determinista de movimientos registrados y presupuestos activos. Las recomendaciones son orientativas y no sustituyen asesoría financiera.</p>
        </section>
      )}

      {error && <div className="feedback error" role="alert">{error}</div>}
      {notice && <div className="feedback success" role="status">{notice}</div>}
      <footer><span>FINOVA · Versión inicial 0.1.0</span><span>Datos protegidos por autenticación · API {API_URL}</span></footer>
    </main>
  );
}
