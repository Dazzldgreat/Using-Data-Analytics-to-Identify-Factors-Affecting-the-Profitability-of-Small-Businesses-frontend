import { useEffect, useId, useRef, useState } from "react";
import { Calculator, Database, FileUp, Plus, Sparkles, UploadCloud, X } from "lucide-react";
import { useWorkspace } from "./context.js";
import { CSV_TEMPLATE, downloadFile, number, factorValue } from "./format.js";

export const COLORS = ["#5359dd", "#7c83f0", "#a9aefa", "#8fb8ea", "#7cc3a3", "#f0b770", "#e99a8a", "#b49ae0"];
export const NEGATIVE = "#f2a28f";
export const AXIS = { fill: "#8f93a5", fontSize: 11 };
export const GRID = "#eef0f6";
/** Category axis for industry names: angled so long names never overlap, even on phones. */
export const INDUSTRY_AXIS = {
  tickLine: false,
  axisLine: false,
  interval: 0,
  angle: -32,
  textAnchor: "end",
  height: 62,
  tick: { ...AXIS, fontSize: 10.5 },
  tickFormatter: (v) => (v.length > 14 ? `${v.slice(0, 13)}…` : v),
};

export function PageHeading({ eyebrow = "BUSINESS INTELLIGENCE", title, subtitle, children }) {
  return (
    <section className="page-heading">
      <div>
        <div className="eyebrow"><span className="live-dot" /> {eyebrow}</div>
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {children && <div className="heading-actions">{children}</div>}
    </section>
  );
}

export function MetricCard({ label, value, note, icon: Icon, tone }) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        <span className={`metric-icon ${tone}`}><Icon size={18} strokeWidth={2} /></span>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-note"><span className="metric-caption">{note}</span></div>
    </article>
  );
}

export function Panel({ title, subtitle, info, actions, className = "", children, id }) {
  return (
    <article className={`panel padded-panel ${className}`} id={id}>
      <div className="panel-heading">
        <div>
          <div className="panel-title-row">
            <h2>{title}</h2>
            {info && <span className="info-dot" title={info}>i</span>}
          </div>
          {subtitle && <p className="panel-subtitle">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </article>
  );
}

/** Tooltip that formats each series by type. `formats` maps dataKey -> formatter. */
export function ChartTooltip({ active, payload, label, formats = {}, titleKey }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload ?? {};
  const title = (titleKey && row[titleKey]) || label || row.name || row.industry || "Business";
  return (
    <div className="chart-tooltip">
      <strong>{title}</strong>
      {titleKey === "name" && row.industry && <div className="tooltip-sub">{row.industry}</div>}
      {payload.map((item) => {
        const format = formats[item.dataKey] ?? ((value) => number(value, 1));
        return (
          <div className="tooltip-line" key={item.dataKey}>
            <span style={{ background: item.color || item.fill || "#777dec" }} />
            {item.name}: <b>{format(item.value)}</b>
          </div>
        );
      })}
    </div>
  );
}

export function ScatterTooltip({ active, payload, factor }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <strong>{row.name || "Business"}</strong>
      <div className="tooltip-sub">{row.industry}</div>
      <div className="tooltip-line"><span style={{ background: "#777dec" }} />{factor.factor}: <b>{factorValue(row[factor.field], factor.unit)}</b></div>
      <div className="tooltip-line"><span style={{ background: "#7cc3a3" }} />Profit margin: <b>{row.profit_margin.toFixed(1)}%</b></div>
    </div>
  );
}

export function Modal({ title, subtitle, onClose, children, footer, size = "" }) {
  const titleId = useId();
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("modal-open");
    };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className={`modal ${size}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal-header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-button modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel = "Confirm", danger, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch {
      setBusy(false);
    }
  }
  return (
    <Modal title={title} onClose={onClose} size="modal-small" footer={<>
      <button className="button button-secondary" onClick={onClose} disabled={busy}>Cancel</button>
      <button className={`button ${danger ? "button-danger" : "button-primary"}`} onClick={confirm} disabled={busy}>
        {busy ? "Working..." : confirmLabel}
      </button>
    </>}>
      <p className="modal-text">{message}</p>
    </Modal>
  );
}

export function Field({ label, hint, error, children }) {
  return (
    <label className={`field ${error ? "field-error" : ""}`}>
      <span className="field-label">{label}</span>
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-hint">{error}</span>}
    </label>
  );
}

export function FormError({ message }) {
  if (!message) return null;
  return <div className="notice notice-error form-error" role="alert"><X size={15} /><span>{message}</span></div>;
}

export function UploadModal({ onClose }) {
  const { data, uploadFile } = useWorkspace();
  const hasData = (data?.summary?.businesses ?? 0) > 0;
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState("replace");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  function choose(selected) {
    setError("");
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith(".csv")) {
      setError("Choose a file with the .csv extension.");
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setError("CSV uploads must be 5 MB or smaller.");
      return;
    }
    setFile(selected);
  }

  async function submit() {
    if (!file) return setError("Choose a CSV file first.");
    setBusy(true);
    setError("");
    try {
      await uploadFile(file, hasData ? mode : "replace");
      onClose();
    } catch (requestError) {
      setError(requestError.message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Upload business data" subtitle="Import a CSV of businesses. Amounts are read as Naira (₦)." onClose={onClose} footer={<>
      <button className="text-button" onClick={() => downloadFile("profitly-template.csv", CSV_TEMPLATE)}>Download CSV template</button>
      <span className="spacer" />
      <button className="button button-secondary" onClick={onClose} disabled={busy}>Cancel</button>
      <button className="button button-primary" onClick={submit} disabled={busy || !file}><FileUp size={15} /> {busy ? "Analyzing..." : "Upload & analyze"}</button>
    </>}>
      <FormError message={error} />
      <div
        className={`dropzone ${dragging ? "dropzone-active" : ""} ${file ? "dropzone-filled" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files?.[0]); }}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && inputRef.current?.click()}
      >
        <UploadCloud size={26} />
        {file ? <><strong>{file.name}</strong><span>{(file.size / 1024).toFixed(1)} KB · click to choose another file</span></>
          : <><strong>Drop your CSV here or click to browse</strong><span>Up to 5 MB and 5,000 businesses</span></>}
        <input ref={inputRef} type="file" accept=".csv,text/csv" hidden onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ""; }} />
      </div>
      {hasData && (
        <div className="mode-options">
          <label className={`mode-option ${mode === "replace" ? "selected" : ""}`}>
            <input type="radio" name="mode" checked={mode === "replace"} onChange={() => setMode("replace")} />
            <span><strong>Replace existing data</strong><small>Delete the {number(data.summary.businesses)} saved businesses and use this file only.</small></span>
          </label>
          <label className={`mode-option ${mode === "append" ? "selected" : ""}`}>
            <input type="radio" name="mode" checked={mode === "append"} onChange={() => setMode("append")} />
            <span><strong>Add to existing data</strong><small>Keep current businesses and add the rows from this file.</small></span>
          </label>
        </div>
      )}
      <div className="csv-hint">
        <strong>Required columns:</strong> revenue, expenses. <strong>Optional:</strong> name, industry, marketing_spend, employees, business_age.
        Values such as <code>₦1,250,000</code>, <code>N450000</code> or <code>1250000</code> are all accepted.
      </div>
    </Modal>
  );
}

const EMPTY_BUSINESS = { name: "", industry: "", revenue: "", expenses: "", marketing_spend: "", employees: "", business_age: "" };

export function BusinessModal({ business, onClose }) {
  const { saveBusiness, data } = useWorkspace();
  const [form, setForm] = useState(() => business
    ? Object.fromEntries(Object.keys(EMPTY_BUSINESS).map((key) => [key, business[key] ?? ""]))
    : EMPTY_BUSINESS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const industries = (data?.industries ?? []).map((item) => item.industry);
  const revenue = Number(String(form.revenue).replace(/[^\d.]/g, "")) || 0;
  const expenses = Number(String(form.expenses).replace(/[^\d.]/g, "")) || 0;
  const profit = revenue - expenses;
  const margin = revenue ? (profit / revenue) * 100 : 0;

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await saveBusiness(business?.id, form);
      onClose();
    } catch (requestError) {
      setError(requestError.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={business ? "Edit business" : "Add a business"} subtitle="All amounts are annual figures in Naira (₦)." onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        <FormError message={error} />
        <Field label="Business name"><input value={form.name} onChange={set("name")} placeholder="e.g. Sunrise Stores" maxLength={120} autoFocus /></Field>
        <Field label="Industry">
          <input value={form.industry} onChange={set("industry")} placeholder="e.g. Retail" list="industry-options" maxLength={80} />
          <datalist id="industry-options">{industries.map((item) => <option key={item} value={item} />)}</datalist>
        </Field>
        <Field label="Revenue (₦) *"><input value={form.revenue} onChange={set("revenue")} inputMode="decimal" placeholder="18,500,000" required /></Field>
        <Field label="Operating expenses (₦) *"><input value={form.expenses} onChange={set("expenses")} inputMode="decimal" placeholder="15,200,000" required /></Field>
        <Field label="Marketing spend (₦)"><input value={form.marketing_spend} onChange={set("marketing_spend")} inputMode="decimal" placeholder="650,000" /></Field>
        <Field label="Team size"><input value={form.employees} onChange={set("employees")} type="number" min="0" step="1" placeholder="6" /></Field>
        <Field label="Business age (years)"><input value={form.business_age} onChange={set("business_age")} type="number" min="0" step="0.5" placeholder="4" /></Field>
        <div className="form-preview">
          <span>Net profit <strong className={profit < 0 ? "negative-value" : "positive-value"}>{profit < 0 ? "-" : ""}₦{Math.abs(profit).toLocaleString("en-NG")}</strong></span>
          <span>Margin <strong className={profit < 0 ? "negative-value" : "positive-value"}>{margin.toFixed(1)}%</strong></span>
        </div>
        <div className="form-actions full">
          <button type="button" className="button button-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="button button-primary" disabled={busy}>{busy ? "Saving..." : business ? "Save changes" : "Add business"}</button>
        </div>
      </form>
    </Modal>
  );
}

export function EmptyData({ title = "Start with your business data", text }) {
  const { openUpload, openBusiness, loadSample } = useWorkspace();
  const [busy, setBusy] = useState(false);
  return (
    <div className="empty-state panel">
      <div className="empty-icon"><Database size={22} /></div>
      <h2>{title}</h2>
      <p>{text ?? "Analyse your own business, upload a CSV of many businesses, or explore with a sample Nigerian SME dataset to see profitability analysis in Naira."}</p>
      <div className="empty-actions">
        <a className="button button-primary" href="#/assess"><Calculator size={15} /> Analyse my business</a>
        <button className="button button-secondary" onClick={openUpload}><FileUp size={15} /> Upload CSV</button>
        <button className="button button-secondary" onClick={() => openBusiness()}><Plus size={15} /> Add a business</button>
        <button className="button button-secondary" disabled={busy} onClick={async () => { setBusy(true); try { await loadSample(); } finally { setBusy(false); } }}>
          <Sparkles size={15} /> {busy ? "Loading..." : "Load sample data"}
        </button>
      </div>
    </div>
  );
}

export function strengthClass(factor) {
  if (factor.strength === "None") return "strength-none";
  return factor.correlation < 0 ? "strength-negative" : "strength-positive";
}
