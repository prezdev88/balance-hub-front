import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "./lib/api";
import type { RemoteIncomeOverview, RemoteIncomeTaxRate } from "./types";
import "./remote-income.css";

const initial: RemoteIncomeOverview = { payments: [], taxRates: [] };
const clp = (n: number) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);
const usdFormat = (n: number) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "USD" }).format(n);
const numberFormat = (n: number) => new Intl.NumberFormat("es-CL", { maximumFractionDigits: 2 }).format(n);
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const currentMonth = () => localDate().slice(0, 7);
const monthLabel = (key: string) => new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric" }).format(new Date(`${key}-01T12:00:00`));
const dateLabel = (date: string) => new Intl.DateTimeFormat("es-CL", { dateStyle: "short" }).format(new Date(`${date}T12:00:00`));
const errorText = (error: unknown) => error instanceof Error ? error.message : "Ocurrió un error inesperado.";
const rateFor = (month: string, rates: RemoteIncomeTaxRate[]) => Number([...rates].filter(rate => rate.effectiveMonth.slice(0, 7) <= month).sort((a, b) => b.effectiveMonth.localeCompare(a.effectiveMonth))[0]?.ratePercent ?? 15.25);

export function RemoteIncome() {
  const [overview, setOverview] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [usd, setUsd] = useState("");
  const [exchange, setExchange] = useState("");
  const [manual, setManual] = useState(false);
  const [manualClp, setManualClp] = useState("");
  const [receipt, setReceipt] = useState("");
  const [date, setDate] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth());
  const [lastYear, setLastYear] = useState(true);
  const [taxOpen, setTaxOpen] = useState(false);
  const [newRate, setNewRate] = useState("");
  const calculatedClp = Number(usd) > 0 && Number(exchange) > 0 ? Math.round(Number(usd) * Number(exchange)) : 0;
  const amountClp = manual ? Number(manualClp) : calculatedClp;
  const todayMonth = currentMonth();
  const startDate = new Date(); startDate.setDate(1); startDate.setMonth(startDate.getMonth() - 11);
  const startMonth = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, "0")}`;
  const years = [...new Set([Number(selectedMonth.slice(0, 4)), ...Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i), ...overview.payments.map(p => Number(p.paymentDate.slice(0, 4)))])].sort((a, b) => b - a);
  const visible = overview.payments.filter(p => { const m = p.paymentDate.slice(0, 7); return lastYear ? m >= startMonth && m <= todayMonth : m === selectedMonth; }).sort((a, b) => b.paymentDate.localeCompare(a.paymentDate) || b.createdAt.localeCompare(a.createdAt));
  const total = visible.reduce((sum, p) => sum + Number(p.amountClp), 0);
  const tax = visible.reduce((sum, p) => sum + Number(p.taxClp), 0);
  const allTotal = overview.payments.reduce((sum, p) => sum + Number(p.amountClp), 0);
  const allTax = overview.payments.reduce((sum, p) => sum + Number(p.taxClp), 0);

  useEffect(() => { let active = true; api.getRemoteIncomeOverview().then(data => { if (active) setOverview(data); }).catch(e => { if (active) setError(`No se pudieron cargar los ingresos remotos: ${errorText(e)}`); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, []);

  async function savePayment(event: FormEvent) {
    event.preventDefault();
    if (!/^\d+$/.test(receipt) || !Number.isFinite(amountClp) || amountClp < 1 || !Number.isInteger(amountClp) || Number(usd) <= 0 || Number(exchange) <= 0) { setError("Revisa la boleta y los montos ingresados."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const payment = await api.createRemoteIncomePayment({ receiptNumber: receipt, paymentDate: date || localDate(), amountUsd: usd, exchangeRateClp: exchange, amountClp: String(amountClp) });
      setOverview(previous => ({ ...previous, payments: [...previous.payments, payment] }));
      try { setOverview(await api.getRemoteIncomeOverview()); } catch { setNotice("Pago guardado. No se pudo actualizar el historial; vuelve a abrir la sección."); }
      setUsd(""); setExchange(""); setManual(false); setManualClp(""); setReceipt(""); setDate("");
      setNotice(current => current || "Pago guardado.");
      if (payment.paymentDate.slice(0, 7) < startMonth || payment.paymentDate.slice(0, 7) > todayMonth) { setSelectedMonth(payment.paymentDate.slice(0, 7)); setLastYear(false); }
    } catch (e) { setError(`No se pudo guardar el pago: ${errorText(e)}`); } finally { setSaving(false); }
  }

  async function saveRate(event: FormEvent) {
    event.preventDefault(); const rate = Number(newRate);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) { setError("La tasa debe estar entre 0 y 100 %."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const saved = await api.setRemoteIncomeTaxRate({ effectiveMonth: `${todayMonth}-01`, ratePercent: newRate });
      setOverview(previous => ({ ...previous, taxRates: [...previous.taxRates.filter(item => item.effectiveMonth.slice(0, 7) !== todayMonth), saved] }));
      setTaxOpen(false); setNotice("Porcentaje actualizado.");
      try { setOverview(await api.getRemoteIncomeOverview()); } catch { setNotice("Porcentaje actualizado. No se pudo recargar el historial; vuelve a abrir la sección."); }
    } catch (e) { setError(`No se pudo cambiar el porcentaje: ${errorText(e)}`); } finally { setSaving(false); }
  }

  return <section className="remote-income">
    <header className="remote-heading"><h2>Ingresos remotos</h2><p>Registra pagos y revisa el impuesto calculado de cada mes.</p></header>
    {error && <p className="notice error" role="alert">{error}</p>}{notice && <p className="notice success" role="status">{notice}</p>}
    <div className="panel remote-payment-panel">
      <div className="remote-panel-head"><h3>Registrar pago</h3><button type="button" className="secondary" onClick={() => { setNewRate(String(rateFor(todayMonth, overview.taxRates))); setTaxOpen(true); }}>Impuesto vigente: {numberFormat(rateFor(todayMonth, overview.taxRates))} % · Cambiar</button></div>
      <form className="form-grid remote-form" onSubmit={savePayment}>
        <label>Monto recibido (USD)<input type="number" min="0.01" step="0.01" value={usd} onChange={e => setUsd(e.target.value)} required /></label>
        <label>Precio del dólar ese día (CLP por USD)<input type="number" min="0.01" step="0.01" value={exchange} onChange={e => setExchange(e.target.value)} required /></label>
        <label>Monto en pesos (CLP)<span className="remote-amount"><input type="number" min="1" step="1" readOnly={!manual} value={manual ? manualClp : calculatedClp || ""} onChange={e => setManualClp(e.target.value)} required /><button type="button" className="secondary" aria-label={manual ? "Volver al cálculo automático" : "Editar monto en pesos"} onClick={() => { setManual(!manual); setManualClp(String(calculatedClp || "")); }}>{manual ? "↺" : "✎"}</button></span><small>{manual ? "Monto editado manualmente." : "USD × precio del dólar, redondeado al peso."}</small></label>
        <label>Número de boleta<input type="text" inputMode="numeric" pattern="[0-9]+" value={receipt} onChange={e => setReceipt(e.target.value)} required /></label>
        <label>Fecha de pago<input type="date" value={date} onChange={e => setDate(e.target.value)} /><small>Vacía: fecha actual.</small></label>
        <div><button type="submit" disabled={saving || loading || Boolean(error && !overview.payments.length && error.startsWith("No se pudieron cargar"))}>Guardar pago</button></div>
      </form>
    </div>
    <div className="panel remote-history"><div className="remote-panel-head"><h3>{lastYear ? "Pagos de los últimos 12 meses" : `Pagos de ${monthLabel(selectedMonth)}`}</h3><div className="remote-filters"><button type="button" className={lastYear ? "active" : "secondary"} aria-pressed={lastYear} onClick={() => setLastYear(true)}>Últimos 12 meses</button><select aria-label="Mes del historial" value={Number(selectedMonth.slice(5))} onChange={e => { setSelectedMonth(`${selectedMonth.slice(0, 4)}-${e.target.value.padStart(2, "0")}`); setLastYear(false); }}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{new Intl.DateTimeFormat("es-CL", { month: "long" }).format(new Date(2020, i, 1))}</option>)}</select><select aria-label="Año del historial" value={selectedMonth.slice(0, 4)} onChange={e => { setSelectedMonth(`${e.target.value}-${selectedMonth.slice(5)}`); setLastYear(false); }}>{years.map(y => <option key={y}>{y}</option>)}</select></div></div>
      {loading ? <p>Cargando pagos…</p> : <><div className="table-wrap"><table className="remote-table"><thead><tr>{["Fecha", "Boleta Nº", "Recibido (USD)", "Dólar del día", "Monto (CLP)", "Impuesto (%)", "Impuesto (CLP)", "Líquido (CLP)"].map(label => <th key={label}>{label}</th>)}</tr></thead><tbody>{visible.map(p => <tr key={p.id}><td data-label="Fecha">{dateLabel(p.paymentDate)}</td><td data-label="Boleta Nº">{p.receiptNumber}</td><td data-label="Recibido (USD)">{usdFormat(Number(p.amountUsd))}</td><td data-label="Dólar del día">{clp(Number(p.exchangeRateClp))}</td><td data-label="Monto (CLP)">{clp(Number(p.amountClp))}</td><td data-label="Impuesto (%)" className="remote-tax">{numberFormat(Number(p.appliedRatePercent))} %</td><td data-label="Impuesto (CLP)" className="remote-tax">{clp(Number(p.taxClp))}</td><td data-label="Líquido (CLP)" className="remote-net">{clp(Number(p.netClp))}</td></tr>)}</tbody></table></div>{visible.length === 0 && <p>No hay pagos en este período.</p>}</>}
      <div className="remote-metrics"><div className="remote-metric income"><span>▣ Total del período</span><strong>{clp(total)}</strong></div><div className="remote-metric tax"><span>▤ Impuesto a pagar (según cada pago)</span><strong>{clp(tax)}</strong></div><div className="remote-metric net"><span>✓ Después del impuesto</span><strong>{clp(total - tax)}</strong></div></div>
      <div className="remote-historical"><h3>Acumulado histórico</h3><div className="remote-metrics"><div className="remote-metric income"><span>▣ Total histórico recibido</span><strong>{clp(allTotal)}</strong></div><div className="remote-metric tax"><span>▤ Impuestos históricos calculados</span><strong>{clp(allTax)}</strong></div></div></div>
    </div>
    {taxOpen && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setTaxOpen(false); }}><div className="modal remote-tax-modal" role="dialog" aria-modal="true" aria-labelledby="remote-tax-title"><h3 id="remote-tax-title">Cambiar porcentaje de impuesto</h3><p>La nueva tasa se aplicará a los pagos que registres después del cambio. Los pagos guardados conservarán su porcentaje e impuesto.</p><form className="form-grid" onSubmit={saveRate}><label>Nuevo porcentaje (%)<input type="number" min="0" max="100" step="0.01" value={newRate} onChange={e => setNewRate(e.target.value)} required /></label><div className="remote-modal-actions"><button type="button" className="secondary" onClick={() => setTaxOpen(false)}>Cancelar</button><button disabled={saving}>Guardar porcentaje</button></div></form></div></div>}
  </section>;
}
