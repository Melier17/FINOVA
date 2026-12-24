import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@finova/shared";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3000/api").replace(/\/$/, "");
function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
const today = () => localDateString(new Date());
type User = { id: string; email: string; displayName: string };
type FinanceSpace = { id: string; name: string; type: "PERSONAL" | "FAMILY"; defaultCurrency: string };
type Account = { id: string; name: string; type: string; currency: string; openingBalance: string; balance: string };
type Category = { id: string; name: string; type: "INCOME" | "EXPENSE"; color?: string | null };
type Transaction = { id: string; type: "INCOME" | "EXPENSE"; amount: string; currency: string; description?: string | null; occurredAt: string; category?: { id: string; name: string; color?: string | null } | null };
type Budget = { id: string; name: string; amount: string; currency: string; period: string; startsAt: string; endsAt: string; spent: string; remaining: string; percentageUsed: string; isExceeded: boolean; category: { name: string; color?: string | null } };
type Transfer = { id: string; fromAccountId: string; toAccountId: string; amount: string; currency: string; occurredAt: string; description?: string | null; fromAccount: { name: string }; toAccount: { name: string } };
type Report = { period: { from: string; to: string }; currency: string; totals: { income: string; expenses: string; net: string; transactionCount: number }; categories: { categoryId: string | null; name: string; color?: string | null; type: string; amount: string; transactionCount: number }[] };
type Recommendation = { code: string; priority: "high" | "medium" | "info"; title: string; message: string; difference?: string; available?: string; categoryName?: string; sharePercent?: string; spent?: string; limit?: string; percentageUsed?: string };
type RecommendationResponse = { currency: string; period: { from: string; to: string; days: number }; recommendations: Recommendation[] };
type Tab = "overview" | "accounts" | "movements" | "budgets" | "categories" | "reports";

function money(value?: string, currency = "COP") {
  if (value === undefined || value === null || value === "") return "—";
  return new Intl.NumberFormat("es-CO", { style: "currency", currency }).format(Number(value));
}
function decimalToScaled(value: string): bigint {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value);
  if (!match) return 0n;
  const magnitude = BigInt(match[2]) * 10000n + BigInt((match[3] ?? "").padEnd(4, "0").slice(0, 4));
  return match[1] === "-" ? -magnitude : magnitude;
}
function dateLabel(value: string) {
  return new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
}
function value(form: HTMLFormElement, key: string) {
  return String(new FormData(form).get(key) ?? "").trim();
}

export default function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem("finova_token") ?? "");
  const [user, setUser] = useState<User | null>(null);
  const [spaces, setSpaces] = useState<FinanceSpace[]>([]);
  const [selectedSpace, setSelectedSpace] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationResponse | null>(null);
  const [selectedAccount, setSelectedAccount] = useState("");
  const [transactionType, setTransactionType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const request = useCallback(async (path: string, options: RequestInit = {}, authToken = token) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}), ...options.headers },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(Array.isArray(payload.message) ? payload.message.join(" ") : payload.message ?? "No fue posible completar la solicitud.");
    return payload;
  }, [token]);

  const loadWorkspace = useCallback(async (authToken: string) => {
    const [profile, list] = await Promise.all([request("/auth/me", {}, authToken), request("/spaces", {}, authToken)]);
    setUser(profile);
    setSpaces(list);
    if (list.length) setSelectedSpace((current) => list.some((space: FinanceSpace) => space.id === current) ? current : list[0].id);
  }, [request]);

  const loadFinance = useCallback(async () => {
    if (!selectedSpace) return;
    setError("");
    const from = new Date(); from.setDate(from.getDate() - 29);
    const fromText = localDateString(from);
    const toText = today();
    const query = new URLSearchParams({ from: fromText, to: toText });
    const results = await Promise.all([
      request(`/spaces/${selectedSpace}/accounts`),
      request(`/spaces/${selectedSpace}/categories`),
      request(`/spaces/${selectedSpace}/budgets`),
      request(`/spaces/${selectedSpace}/transfers`),
      request(`/spaces/${selectedSpace}/reports/summary?${query.toString()}`),
      request(`/spaces/${selectedSpace}/recommendations`),
    ]);
    setAccounts(results[0]); setCategories(results[1]); setBudgets(results[2]); setTransfers(results[3]); setReport(results[4]); setRecommendations(results[5]);
    setSelectedAccount((current) => results[0].some((account: Account) => account.id === current) ? current : results[0][0]?.id ?? "");
  }, [request, selectedSpace]);

  useEffect(() => {
    if (!token) return;
    loadWorkspace(token).catch((err: Error) => {
      setError(err.message); sessionStorage.removeItem("finova_token"); setToken("");
    });
  }, [token, loadWorkspace]);

  useEffect(() => {
    if (!token || !selectedSpace) return;
    loadFinance().catch((err: Error) => setError(err.message));
  }, [token, selectedSpace, loadFinance]);

  useEffect(() => {
    if (!token || !selectedSpace || !selectedAccount) { setTransactions([]); return; }
    request(`/spaces/${selectedSpace}/accounts/${selectedAccount}/transactions`)
      .then(setTransactions).catch((err: Error) => setError(err.message));
  }, [token, selectedSpace, selectedAccount, request]);

  async function submitAuth(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError(""); setNotice("");
    try {
      const payload = await request(`/auth/${mode === "register" ? "register" : "login"}`, {
        method: "POST", body: JSON.stringify(mode === "register" ? { email, password, displayName } : { email, password }),
      }, "");
      sessionStorage.setItem("finova_token", payload.accessToken); setToken(payload.accessToken);
      setNotice(mode === "register" ? "Tu espacio personal está listo." : "Sesión iniciada correctamente."); setPassword("");
    } catch (err) { setError(err instanceof Error ? err.message : "Error de conexión."); }
    finally { setLoading(false); }
  }

  function logout() {
    sessionStorage.removeItem("finova_token"); setToken(""); setUser(null); setSpaces([]); setSelectedSpace("");
    setAccounts([]); setCategories([]); setTransactions([]); setBudgets([]); setTransfers([]); setReport(null); setRecommendations(null);
    setNotice("Sesión cerrada.");
  }

  async function submitResource(event: FormEvent<HTMLFormElement>, endpoint: string, build: (form: HTMLFormElement) => object, success: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = build(form);
    setSaving(true); setError(""); setNotice("");
    try {
      await request(endpoint, { method: "POST", body: JSON.stringify(payload) });
      form.reset(); await loadFinance();
      setNotice(success);
    } catch (err) { setError(err instanceof Error ? err.message : "No se pudo guardar el registro."); }
    finally { setSaving(false); }
  }

  const activeSpace = spaces.find((space) => space.id === selectedSpace);
  const activeAccount = accounts.find((account) => account.id === selectedAccount);
  const balanceByCurrency = useMemo(() => {
    const totals = new Map<string, bigint>();
    for (const account of accounts) {
      totals.set(account.currency, (totals.get(account.currency) ?? 0n) + decimalToScaled(account.balance));
    }
    return Array.from(totals, ([currency, amount]) => ({ currency, amount: Number(amount) / 10000 }));
  }, [accounts]);
  const incomeCategories = categories.filter((category) => category.type === "INCOME");
  const expenseCategories = categories.filter((category) => category.type === "EXPENSE");

  return (
    <main className="shell">
      <nav className="topbar" aria-label="Navegación principal">
        <a className="brand" href="/"><span className="brand-mark">F</span> FINOVA</a>
        <div className="nav-actions"><span className="environment">{token ? "ESPACIO FINANCIERO" : "GESTIÓN INTELIGENTE"}</span>{token && <button className="text-button" onClick={logout}>Cerrar sesión</button>}</div>
      </nav>

      {!token ? (
        <section className="hero">
          <div className="eyebrow"><span className="status-dot" /> TU PANORAMA FINANCIERO, MÁS CLARO</div>
          <h1>{PRODUCT_NAME}<br /><span>finanzas con perspectiva.</span></h1>
          <p className="tagline">{PRODUCT_TAGLINE}</p>
          <div className="auth-layout">
            <div className="auth-copy"><h2>Organiza. Comprende. Anticipa.</h2><p>Administra tus cuentas, registra movimientos y recibe recomendaciones basadas en tus propios datos.</p><ul><li>Finanzas personales y familiares</li><li>Presupuestos, reportes y alertas</li><li>Recomendaciones transparentes</li></ul></div>
            <form className="auth-card" onSubmit={submitAuth}>
              <div className="auth-tabs"><button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Iniciar sesión</button><button type="button" className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>Crear cuenta</button></div>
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
            <div><div className="eyebrow"><span className="status-dot" /> TU RESUMEN INTELIGENTE</div><h1>Hola, <span>{user?.displayName?.split(" ")[0] ?? "de nuevo"}.</span></h1><p className="tagline">Una lectura clara de tus finanzas.</p></div>
            {spaces.length > 0 && <label className="space-picker">Espacio financiero<select value={selectedSpace} onChange={(e) => setSelectedSpace(e.target.value)}>{spaces.map((space) => <option key={space.id} value={space.id}>{space.name} · {space.type === "FAMILY" ? "Familiar" : "Personal"}</option>)}</select></label>}
          </div>
          <div className="summary-strip"><span>{activeSpace?.name ?? "Cargando espacio…"}</span><span>Moneda base · {activeSpace?.defaultCurrency ?? "COP"}</span><span>{accounts.length} cuentas activas</span></div>
          <div className="workspace-nav" role="tablist" aria-label="Secciones financieras">
            {([["overview","Resumen"],["accounts","Cuentas"],["movements","Movimientos"],["budgets","Presupuestos"],["categories","Categorías"],["reports","Reportes"]] as [Tab,string][]).map(([key,label]) => <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? "selected" : ""} onClick={() => setTab(key)}>{label}</button>)}
          </div>

          {tab === "overview" && <>
            <div className="overview-cards">
              <article className="overview-card balance-card"><span>SALDOS POR MONEDA</span><strong className="balance-values">{balanceByCurrency.length ? balanceByCurrency.map(({currency,amount}) => <span key={currency}>{money(String(amount),currency)}</span>) : money("0",activeSpace?.defaultCurrency ?? "COP")}</strong><small>Se muestran por separado para no mezclar monedas.</small></article>
              <article className="overview-card"><span>INGRESOS · 30 DÍAS</span><strong>{money(report?.totals.income, report?.currency)}</strong><small>Según movimientos registrados</small></article>
              <article className="overview-card"><span>GASTOS · 30 DÍAS</span><strong>{money(report?.totals.expenses, report?.currency)}</strong><small>Según movimientos registrados</small></article>
              <article className="overview-card"><span>BALANCE NETO · 30 DÍAS</span><strong className={Number(report?.totals.net ?? 0) >= 0 ? "positive" : "negative"}>{money(report?.totals.net, report?.currency)}</strong><small>{report?.totals.transactionCount ?? 0} movimientos</small></article>
            </div>
            <div className="section-heading"><div><span className="section-kicker">ANÁLISIS AUTOMÁTICO</span><h2>Recomendaciones financieras</h2></div><span className="live-label">● Datos de tu espacio</span></div>
            {!recommendations ? <div className="empty-state">Cargando tu análisis…</div> : recommendations.recommendations.length === 0 ? <div className="empty-state"><div className="empty-icon">✦</div><h3>Todo tranquilo por ahora</h3><p>Registra movimientos y presupuestos para mantener tu análisis actualizado.</p></div> : <div className="recommendation-grid">{recommendations.recommendations.map((item) => <article className={`recommendation-card priority-${item.priority}`} key={item.code + (item.categoryName ?? item.title)}><div className="card-meta"><span>{item.priority === "high" ? "ATENCIÓN" : item.priority === "medium" ? "SEGUIMIENTO" : "OPORTUNIDAD"}</span><span>{item.code.replaceAll("_", " ")}</span></div><h3>{item.title}</h3><p>{item.message}</p><div className="metric-row">{item.difference && <div><small>Diferencia</small><strong>{money(item.difference, recommendations.currency)}</strong></div>}{item.available && <div><small>Disponible</small><strong>{money(item.available, recommendations.currency)}</strong></div>}{item.categoryName && <div><small>{item.categoryName}</small><strong>{item.sharePercent}%</strong></div>}{item.percentageUsed && <div><small>Uso del presupuesto</small><strong>{item.percentageUsed}%</strong></div>}</div></article>)}</div>}
          </>}

          {tab === "accounts" && <div className="content-grid">
            <div><div className="section-heading"><div><span className="section-kicker">PATRIMONIO REGISTRADO</span><h2>Tus cuentas</h2></div></div>
              {accounts.length ? <div className="data-list">{accounts.map((account) => <button className={`data-row account-row ${selectedAccount === account.id ? "row-active" : ""}`} key={account.id} onClick={() => {setSelectedAccount(account.id);setTab("movements");}}><span className="account-symbol">{account.type === "CASH" ? "$" : account.type === "CREDIT" ? "↗" : "▤"}</span><span className="row-main"><strong>{account.name}</strong><small>{account.type} · {account.currency}</small></span><strong className="row-amount">{money(account.balance, account.currency)}</strong></button>)}</div> : <div className="empty-state">Aún no tienes cuentas. Crea la primera para comenzar.</div>}
            </div>
            <form className="form-panel" onSubmit={(e) => submitResource(e, `/spaces/${selectedSpace}/accounts`, (form) => ({name:value(form,"name"),type:value(form,"type"),currency:value(form,"currency") || activeSpace?.defaultCurrency || "COP",openingBalance:value(form,"openingBalance") || "0"}), "Cuenta creada correctamente.")}>
              <span className="section-kicker">NUEVA CUENTA</span><h3>Agregar cuenta</h3>
              <label>Nombre<input name="name" required minLength={2} maxLength={100} placeholder="Ej. Cuenta principal" /></label>
              <label>Tipo<select name="type" defaultValue="BANK"><option value="CASH">Efectivo</option><option value="BANK">Cuenta bancaria</option><option value="SAVINGS">Ahorros</option><option value="CREDIT">Crédito</option><option value="OTHER">Otro</option></select></label>
              <label>Moneda<input name="currency" maxLength={3} pattern="[A-Z]{3}" defaultValue={activeSpace?.defaultCurrency ?? "COP"} /></label>
              <label>Saldo inicial<input name="openingBalance" inputMode="decimal" pattern="-?\d{1,15}(\.\d{1,4})?" defaultValue="0" /></label>
              <button className="primary-button" disabled={saving}>{saving ? "Guardando…" : "Crear cuenta"}</button>
            </form>
          </div>}

          {tab === "movements" && <div className="content-grid">
            <div><div className="section-heading"><div><span className="section-kicker">ACTIVIDAD</span><h2>Movimientos recientes</h2></div></div>
              <label className="inline-picker">Cuenta<select value={selectedAccount} onChange={(e) => setSelectedAccount(e.target.value)}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
              {transactions.length ? <div className="data-list">{transactions.map((tx) => <div className="data-row" key={tx.id}><span className={`movement-symbol ${tx.type.toLowerCase()}`}>{tx.type === "INCOME" ? "＋" : "−"}</span><span className="row-main"><strong>{tx.description || tx.category?.name || (tx.type === "INCOME" ? "Ingreso" : "Gasto")}</strong><small>{tx.category?.name ?? "Sin categoría"} · {dateLabel(tx.occurredAt)}</small></span><strong className={`row-amount ${tx.type === "INCOME" ? "positive" : "negative"}`}>{tx.type === "INCOME" ? "+" : "−"}{money(tx.amount,tx.currency)}</strong></div>)}</div> : <div className="empty-state">No hay movimientos para esta cuenta todavía.</div>}
              <div className="subsection"><h3>Transferencias entre cuentas</h3>{transfers.length ? transfers.slice(0,8).map((transfer) => <div className="transfer-row" key={transfer.id}><span>{transfer.fromAccount.name} → {transfer.toAccount.name}</span><strong>{money(transfer.amount,transfer.currency)}</strong></div>) : <p className="muted-copy">Todavía no hay transferencias.</p>}</div>
            </div>
            <div className="form-stack">
              <form className="form-panel" onSubmit={(e) => submitResource(e, `/spaces/${selectedSpace}/accounts/${selectedAccount}/transactions`, (form) => ({type:value(form,"type"),amount:value(form,"amount"),categoryId:value(form,"categoryId") || undefined,occurredAt:new Date(value(form,"occurredAt") + "T12:00:00.000Z").toISOString(),description:value(form,"description") || undefined}), "Movimiento registrado.")}>
                <span className="section-kicker">REGISTRO</span><h3>Nuevo movimiento</h3>
                <label>Tipo<select name="type" value={transactionType} onChange={(e) => setTransactionType(e.target.value as "INCOME" | "EXPENSE")}><option value="EXPENSE">Gasto</option><option value="INCOME">Ingreso</option></select></label>
                <label>Valor<input name="amount" required inputMode="decimal" pattern="\d{1,15}(\.\d{1,4})?" placeholder="0" /></label>
                <label>Categoría<select name="categoryId" defaultValue=""><option value="">Sin categoría</option>{(transactionType === "INCOME" ? incomeCategories : expenseCategories).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
                <label>Fecha<input name="occurredAt" type="date" required defaultValue={today()} /></label>
                <label>Descripción<input name="description" maxLength={500} placeholder="Detalle opcional" /></label>
                <button className="primary-button" disabled={saving || !selectedAccount}>{saving ? "Guardando…" : "Guardar movimiento"}</button>
              </form>
              <form key={selectedAccount} className="form-panel" onSubmit={(e) => submitResource(e, `/spaces/${selectedSpace}/transfers`, (form) => ({fromAccountId:value(form,"fromAccountId"),toAccountId:value(form,"toAccountId"),amount:value(form,"amount"),occurredAt:new Date(value(form,"occurredAt") + "T12:00:00.000Z").toISOString(),description:value(form,"description") || undefined}), "Transferencia registrada.")}>
                <span className="section-kicker">ENTRE TUS CUENTAS</span><h3>Transferir saldo</h3>
                <label>Desde<select name="fromAccountId" required defaultValue={selectedAccount}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
                <label>Hacia<select name="toAccountId" required defaultValue={accounts.find((account) => account.id !== selectedAccount)?.id ?? ""}>{accounts.filter((account) => account.id !== selectedAccount).map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
                <label>Valor<input name="amount" required inputMode="decimal" pattern="\d{1,15}(\.\d{1,4})?" /></label>
                <label>Fecha<input name="occurredAt" type="date" required defaultValue={today()} /></label>
                <label>Descripción<input name="description" maxLength={500} /></label>
                <button className="secondary-button" disabled={saving || accounts.length < 2}>Registrar transferencia</button>
              </form>
            </div>
          </div>}

          {tab === "budgets" && <div className="content-grid">
            <div><div className="section-heading"><div><span className="section-kicker">CONTROL DE GASTOS</span><h2>Presupuestos</h2></div></div>
              {budgets.length ? <div className="budget-list">{budgets.map((budget) => <article className="budget-card" key={budget.id}><div className="budget-head"><div><strong>{budget.name}</strong><small>{budget.category.name} · {budget.period}</small></div><strong>{money(budget.spent,budget.currency)} / {money(budget.amount,budget.currency)}</strong></div><div className="progress-track"><span className={budget.isExceeded ? "over" : ""} style={{width:`${Math.min(Number(budget.percentageUsed),100)}%`}} /></div><div className="budget-foot"><span>{budget.percentageUsed}% utilizado</span><span>{budget.isExceeded ? "Límite superado" : `Restante: ${money(budget.remaining,budget.currency)}`}</span></div></article>)}</div> : <div className="empty-state">Aún no has creado presupuestos.</div>}
            </div>
            <form className="form-panel" onSubmit={(e) => submitResource(e, `/spaces/${selectedSpace}/budgets`, (form) => ({name:value(form,"name"),categoryId:value(form,"categoryId"),amount:value(form,"amount"),period:value(form,"period"),startsAt:new Date(value(form,"startsAt") + "T12:00:00.000Z").toISOString(),endsAt:new Date(value(form,"endsAt") + "T12:00:00.000Z").toISOString()}), "Presupuesto creado.")}>
              <span className="section-kicker">NUEVO LÍMITE</span><h3>Crear presupuesto</h3>
              <label>Nombre<input name="name" required minLength={2} maxLength={100} placeholder="Ej. Alimentación mensual" /></label>
              <label>Categoría de gasto<select name="categoryId" required>{expenseCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
              <label>Valor límite<input name="amount" required inputMode="decimal" pattern="\d{1,15}(\.\d{1,4})?" /></label>
              <label>Periodo<select name="period" defaultValue="MONTHLY"><option value="WEEKLY">Semanal</option><option value="MONTHLY">Mensual</option><option value="YEARLY">Anual</option></select></label>
              <label>Desde<input name="startsAt" type="date" required defaultValue={today()} /></label>
              <label>Hasta<input name="endsAt" type="date" required defaultValue={new Date(new Date().setDate(new Date().getDate()+30)).toISOString().slice(0,10)} /></label>
              <button className="primary-button" disabled={saving || !expenseCategories.length}>{saving ? "Guardando…" : "Crear presupuesto"}</button>
              {!expenseCategories.length && <small className="hint">Primero crea una categoría de gasto.</small>}
            </form>
          </div>}

          {tab === "categories" && <div className="content-grid">
            <div><div className="section-heading"><div><span className="section-kicker">ORGANIZACIÓN</span><h2>Tus categorías</h2></div></div>
              <div className="category-columns"><div><h3>Gastos</h3>{expenseCategories.map((category) => <div className="category-row" key={category.id}><i style={{background:category.color ?? "#ed805d"}} />{category.name}</div>)}{!expenseCategories.length && <p className="muted-copy">Sin categorías de gasto.</p>}</div><div><h3>Ingresos</h3>{incomeCategories.map((category) => <div className="category-row" key={category.id}><i style={{background:category.color ?? "#3857d6"}} />{category.name}</div>)}{!incomeCategories.length && <p className="muted-copy">Sin categorías de ingreso.</p>}</div></div>
            </div>
            <form className="form-panel" onSubmit={(e) => submitResource(e, `/spaces/${selectedSpace}/categories`, (form) => ({name:value(form,"name"),type:value(form,"type"),color:value(form,"color") || undefined}), "Categoría creada.")}>
              <span className="section-kicker">NUEVA CATEGORÍA</span><h3>Agregar categoría</h3>
              <label>Nombre<input name="name" required minLength={2} maxLength={80} placeholder="Ej. Transporte" /></label>
              <label>Tipo<select name="type" defaultValue="EXPENSE"><option value="EXPENSE">Gasto</option><option value="INCOME">Ingreso</option></select></label>
              <label>Color<input name="color" type="color" defaultValue="#3857d6" /></label>
              <button className="primary-button" disabled={saving}>{saving ? "Guardando…" : "Crear categoría"}</button>
            </form>
          </div>}

          {tab === "reports" && <><div className="section-heading"><div><span className="section-kicker">ÚLTIMOS 30 DÍAS</span><h2>Reporte financiero</h2></div></div>
            {report && <><div className="overview-cards"><article className="overview-card"><span>INGRESOS</span><strong>{money(report.totals.income,report.currency)}</strong></article><article className="overview-card"><span>GASTOS</span><strong>{money(report.totals.expenses,report.currency)}</strong></article><article className="overview-card"><span>BALANCE NETO</span><strong className={Number(report.totals.net)>=0?"positive":"negative"}>{money(report.totals.net,report.currency)}</strong></article><article className="overview-card"><span>MOVIMIENTOS</span><strong>{report.totals.transactionCount}</strong></article></div>
              <div className="report-panel"><h3>Distribución por categoría</h3>{report.categories.length ? report.categories.map((category) => <div className="report-line" key={String(category.categoryId)+category.type}><div><span>{category.name}</span><small>{category.type === "INCOME" ? "Ingreso" : "Gasto"} · {category.transactionCount} registros</small></div><strong>{money(category.amount,report.currency)}</strong></div>) : <p className="muted-copy">Aún no hay datos suficientes para generar la distribución.</p>}</div></>}
          </>}
          <p className="methodology">Los saldos y reportes se calculan a partir de los registros de este espacio. FINOVA no se conecta a bancos ni realiza transferencias reales.</p>
        </section>
      )}

      {error && <div className="feedback error" role="alert">{error}</div>}
      {notice && <div className="feedback success" role="status">{notice}</div>}
      <footer><span>FINOVA · Versión inicial 0.2.0</span><span>Sesión autenticada · API conectada</span></footer>
    </main>
  );
}
