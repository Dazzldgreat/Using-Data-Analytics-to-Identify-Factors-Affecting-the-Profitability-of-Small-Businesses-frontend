import { useRef, useState } from "react";
import {
  AlertTriangle, ArrowDownRight, ArrowUpRight, BarChart3, Calculator, CheckCircle2, Info, Lightbulb, Minus, RotateCcw,
  Save, Target, TrendingUp, Wallet,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { api } from "../api.js";
import { AXIS, Field, FormError, GRID, MetricCard, PageHeading } from "../components.jsx";
import { navigate, useWorkspace } from "../context.js";
import { naira, nairaCompact, number, percent } from "../format.js";

const EMPTY = { name: "", industry: "", revenue: "", expenses: "", marketing_spend: "", employees: "", business_age: "" };
const TONE_ICON = { good: CheckCircle2, warn: AlertTriangle, bad: AlertTriangle, info: Lightbulb };

const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);

function toNumber(value) {
  return Number(String(value ?? "").replace(/[^\d.]/g, "")) || 0;
}

function formatValue(value, unit) {
  if (value === null || value === undefined) return "—";
  if (unit === "percent") return percent(value);
  if (unit === "naira") return naira(value);
  if (unit === "years") return `${number(value, 1)} yrs`;
  if (unit === "people") return number(value, 1);
  return number(value, 1);
}

function Verdict({ row }) {
  if (row.you === null || row.average === null || row.better === "neutral") return <span className="verdict neutral">For context</span>;
  const higher = row.you > row.average;
  const good = row.better === "higher" ? higher : !higher;
  if (Math.abs(row.you - row.average) < Math.abs(row.average) * 0.02) return <span className="verdict neutral"><Minus size={13} /> On par</span>;
  return (
    <span className={`verdict ${good ? "good" : "bad"}`}>
      {higher ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />} {good ? "Better" : "Worse"}
    </span>
  );
}

function MoneyInput({ value, onChange, placeholder, required }) {
  return (
    <div className="money-input">
      <span>₦</span>
      <input value={value} onChange={onChange} inputMode="decimal" placeholder={placeholder} required={required} />
    </div>
  );
}

export default function AssessPage() {
  const { org, saveBusiness, notify } = useWorkspace();
  const [form, setForm] = useState(EMPTY);
  const [result, setResult] = useState(null);
  const [submitted, setSubmitted] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const resultsRef = useRef(null);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const revenue = toNumber(form.revenue);
  const expenses = toNumber(form.expenses);
  const profit = revenue - expenses;
  const margin = revenue ? (profit / revenue) * 100 : 0;

  async function analyse(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const payload = await api("assess/", { method: "POST", body: form });
      setResult(payload);
      setSubmitted(form);
      setSaved(false);
      window.setTimeout(() => {
        if (window.innerWidth <= 1200) resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setSaving(true);
    try {
      await saveBusiness(null, { ...submitted, name: submitted.name || "My business" });
      setSaved(true);
    } catch (requestError) {
      notify(requestError.message, "error");
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    setForm(EMPTY);
    setResult(null);
    setSubmitted(null);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const b = result?.business;
  const chartData = result ? [
    { name: "You", value: b.profit_margin, kind: "you" },
    ...(result.benchmarks.industry ? [{ name: `${b.industry.length > 14 ? `${b.industry.slice(0, 13)}…` : b.industry} avg.`, value: result.benchmarks.industry.profit_margin, kind: "avg" }] : []),
    { name: "Overall avg.", value: result.benchmarks.overall.profit_margin, kind: "avg" },
    { name: "Top 25%", value: result.benchmarks.top.profit_margin, kind: "top" },
  ].map((row) => ({ ...row, label: `${row.name} · ${percent(row.value)}` })) : [];
  const barColor = { you: b && b.profit_margin < 0 ? "#e98a76" : "#5359dd", avg: "#c5c8fc", top: "#7cc3a3" };

  return (
    <>
      <PageHeading eyebrow="INSTANT ANALYSIS · NO SIGN-UP" title="Analyse my business"
        subtitle="Enter your business details and get your profitability analysis in Naira, compared with similar Nigerian small businesses." />

      <div className="assess-layout">
        <form className="panel padded-panel assess-form" onSubmit={analyse}>
          <h2><Calculator size={16} /> Your business details</h2>
          <p className="panel-subtitle">Use figures for one year. Only revenue and expenses are required.</p>
          <div className="form-stack">
            <FormError message={error} />
            <Field label="Business name"><input value={form.name} onChange={set("name")} placeholder="e.g. Sunrise Stores" maxLength={120} /></Field>
            <Field label="Industry" hint="Used to compare you with similar businesses.">
              <select className="select field-select" value={form.industry} onChange={set("industry")}>
                <option value="">Select your industry</option>
                {org.industries.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </Field>
            <div className="field-row">
              <Field label="Annual revenue *"><MoneyInput value={form.revenue} onChange={set("revenue")} placeholder="15,000,000" required /></Field>
              <Field label="Annual operating expenses *"><MoneyInput value={form.expenses} onChange={set("expenses")} placeholder="12,000,000" required /></Field>
            </div>
            <Field label="Annual marketing spend" hint="Adverts, promotions, social media, flyers, etc.">
              <MoneyInput value={form.marketing_spend} onChange={set("marketing_spend")} placeholder="300,000" />
            </Field>
            <div className="field-row">
              <Field label="Number of staff"><input value={form.employees} onChange={set("employees")} type="number" min="0" step="1" placeholder="6" /></Field>
              <Field label="Years in business"><input value={form.business_age} onChange={set("business_age")} type="number" min="0" step="0.5" placeholder="3" /></Field>
            </div>
            {revenue > 0 && (
              <div className="form-preview">
                <span>Net profit <strong className={profit < 0 ? "negative-value" : "positive-value"}>{naira(profit)}</strong></span>
                <span>Margin <strong className={profit < 0 ? "negative-value" : "positive-value"}>{margin.toFixed(1)}%</strong></span>
              </div>
            )}
            <button className="button button-primary button-block" disabled={busy}>
              <BarChart3 size={16} /> {busy ? "Analysing..." : "Analyse my business"}
            </button>
          </div>
        </form>

        <div className="assess-results" ref={resultsRef}>
          {!result ? (
            <div className="panel padded-panel assess-placeholder">
              <div className="empty-icon"><Target size={22} /></div>
              <h2>Your analysis will appear here</h2>
              <p>Fill in your details and click <strong>Analyse my business</strong>. You'll get:</p>
              <ul>
                <li><CheckCircle2 size={15} /> Your net profit and profit margin in ₦</li>
                <li><CheckCircle2 size={15} /> How you rank against similar Nigerian SMEs</li>
                <li><CheckCircle2 size={15} /> Where your costs, marketing and staffing differ from top performers</li>
                <li><CheckCircle2 size={15} /> Practical recommendations with Naira amounts</li>
              </ul>
              <p className="muted-text">No account needed. Your details stay private to this browser.</p>
            </div>
          ) : (
            <>
              <section className={`status-banner tone-${result.tone}`}>
                <div>
                  <span className="status-label">{b.name || "Your business"} · {b.industry}</span>
                  <h2>{result.status}</h2>
                  <p>
                    Your profit margin of <strong>{percent(b.profit_margin)}</strong> is higher than{" "}
                    <strong>{Math.round(result.percentile)}%</strong> of businesses in {result.source}.
                  </p>
                </div>
                <div className="percentile-ring" style={{ "--pct": `${Math.max(0, Math.min(100, result.percentile))}` }}>
                  <span>{Math.round(result.percentile)}<small>th</small></span>
                  <small>percentile</small>
                </div>
              </section>

              <section className="metrics-grid">
                <MetricCard label="Net profit" value={nairaCompact(b.profit)} note={naira(b.profit)} icon={Wallet} tone={b.profit < 0 ? "red" : "green"} />
                <MetricCard label="Profit margin" value={percent(b.profit_margin)} note={`${cap(result.compare_label)}: ${percent(chartData[1].value)}`} icon={TrendingUp} tone="violet" />
                <MetricCard label="Costs as % of revenue" value={percent(b.cost_ratio)} note={`Top 25%: ${percent(result.benchmarks.top.cost_ratio)}`} icon={BarChart3} tone="amber" />
                <MetricCard label="Revenue per staff" value={b.revenue_per_employee ? nairaCompact(b.revenue_per_employee) : "—"} note={b.employees ? `${number(b.employees)} staff` : "Add staff count"} icon={Target} tone="blue" />
              </section>

              <section className="panel padded-panel">
                <div className="panel-heading"><div><h2>Profit margin comparison</h2>
                  <p className="panel-subtitle">How your margin compares with the benchmark</p></div></div>
                <div className="chart-wrap" style={{ height: 70 + chartData.length * 46 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }} barCategoryGap={10}>
                      <CartesianGrid horizontal={false} stroke={GRID} />
                      <XAxis type="number" unit="%" tickLine={false} axisLine={false} tick={AXIS} domain={[(min) => Math.min(0, Math.floor(min)), "auto"]} />
                      <YAxis type="category" dataKey="label" width={156} tickLine={false} axisLine={false} tick={{ ...AXIS, fill: "#3a3e50", fontWeight: 600 }} />
                      <ReferenceLine x={0} stroke="#cdd1df" />
                      <Bar dataKey="value" radius={[4, 4, 4, 4]} maxBarSize={26} isAnimationActive={false}>
                        {chartData.map((row) => <Cell key={row.label} fill={barColor[row.kind]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="panel padded-panel recommendations">
                <div className="panel-heading"><div><h2><Lightbulb size={16} /> Recommendations</h2>
                  <p className="panel-subtitle">Based on how you compare with {result.source}</p></div></div>
                <div className="recommendation-list">
                  {result.recommendations.map((item) => {
                    const Icon = TONE_ICON[item.tone] ?? Info;
                    return (
                      <div className={`recommendation tone-${item.tone}`} key={item.title}>
                        <span className="recommendation-icon"><Icon size={16} /></span>
                        <div><strong>{item.title}</strong><p>{item.detail}</p></div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="panel data-panel">
                <div className="panel-heading data-panel-heading"><div><h2>You vs. the benchmark</h2>
                  <p className="panel-subtitle">Compared with the {result.compare_label.toLowerCase()} and the most profitable 25% of businesses</p></div></div>
                <div className="table-scroll">
                  <table>
                    <thead><tr><th>Measure</th><th className="num">You</th><th className="num">{cap(result.compare_label)}</th><th className="num">Top 25%</th><th>Verdict</th></tr></thead>
                    <tbody>
                      {result.comparisons.map((row) => (
                        <tr key={row.key}>
                          <td><strong>{row.label}</strong></td>
                          <td className="num"><strong>{formatValue(row.you, row.unit)}</strong></td>
                          <td className="num">{formatValue(row.average, row.unit)}</td>
                          <td className="num">{formatValue(row.top, row.unit)}</td>
                          <td><Verdict row={row} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="table-footer"><span><Info size={13} /> Comparisons show associations, not guaranteed outcomes.</span></div>
              </section>

              <section className="panel padded-panel assess-actions">
                <div>
                  <h2>What next?</h2>
                  <p className="panel-subtitle">{saved ? "Saved. Your business now appears in the dashboards." : "Save this business to include it in your dashboards, or analyse another one."}</p>
                </div>
                <div className="heading-actions">
                  <button className="button button-secondary" onClick={reset}><RotateCcw size={15} /> Analyse another</button>
                  {saved
                    ? <button className="button button-secondary" onClick={() => navigate("businesses")}><Wallet size={15} /> View my data</button>
                    : <button className="button button-primary" onClick={save} disabled={saving}><Save size={15} /> {saving ? "Saving..." : "Save to my data"}</button>}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </>
  );
}
