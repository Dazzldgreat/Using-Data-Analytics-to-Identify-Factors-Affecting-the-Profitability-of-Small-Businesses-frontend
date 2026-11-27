import { useEffect, useState } from "react";
import { Building2, Database, Download, FileUp, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { ConfirmDialog, Field, FormError, PageHeading } from "../components.jsx";
import { useWorkspace } from "../context.js";
import { downloadFile, number, toCsv } from "../format.js";

export default function SettingsPage() {
  const { org, setOrg, data, notify, openUpload, loadSample, clearData } = useWorkspace();
  const [form, setForm] = useState({ name: org.name, sector: org.sector, location: org.location });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(null);
  const count = data?.summary?.businesses ?? org.businesses ?? 0;

  useEffect(() => setForm({ name: org.name, sector: org.sector, location: org.location }), [org.name, org.sector, org.location]);
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      setOrg(await api("workspace/", { method: "PATCH", body: form }));
      notify("Workspace details saved.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function exportCsv() {
    const columns = ["name", "industry", "revenue", "expenses", "marketing_spend", "employees", "business_age"].map((key) => ({ key, label: key }));
    downloadFile("profitly-businesses.csv", toCsv(data?.businesses ?? [], columns));
  }

  return (
    <>
      <PageHeading eyebrow="SETTINGS" title="Workspace settings" subtitle="Name your workspace and manage the data saved in this browser." />

      <section className="panel padded-panel settings-card">
        <h2><Building2 size={16} /> Workspace details</h2>
        <p className="panel-subtitle">Shown in the sidebar and page headers. Optional.</p>
        <form className="form-grid" onSubmit={save}>
          <FormError message={error} />
          <Field label="Business or organization name *"><input value={form.name} onChange={set("name")} required maxLength={120} /></Field>
          <Field label="Sector"><input value={form.sector} onChange={set("sector")} maxLength={80} placeholder="e.g. Retail" /></Field>
          <Field label="Location"><input value={form.location} onChange={set("location")} maxLength={120} placeholder="e.g. Ikeja, Lagos" /></Field>
          <Field label="Reporting currency"><input value="Nigerian Naira (₦ NGN)" disabled /></Field>
          <div className="form-actions full"><button className="button button-primary" disabled={busy}>{busy ? "Saving..." : "Save details"}</button></div>
        </form>
      </section>

      <section className="panel padded-panel settings-card">
        <h2><Database size={16} /> Your data</h2>
        <p className="panel-subtitle">{number(count)} businesses saved in this workspace.</p>
        <div className="heading-actions settings-actions">
          <button className="button button-secondary" onClick={openUpload}><FileUp size={15} /> Upload CSV</button>
          <button className="button button-secondary" onClick={exportCsv} disabled={!count}><Download size={15} /> Export CSV</button>
          <button className="button button-secondary" onClick={() => setConfirm({ title: "Load sample data?", message: "This replaces your saved businesses with 96 sample Nigerian SMEs (values in Naira).", confirmLabel: "Load sample", action: loadSample })}>
            <Sparkles size={15} /> Load sample data
          </button>
          <button className="button button-danger-outline" disabled={!count} onClick={() => setConfirm({ title: "Delete all businesses?", message: `All ${number(count)} saved businesses will be permanently deleted. Export a CSV first if you need a copy.`, confirmLabel: "Delete all", danger: true, action: clearData })}>
            <Trash2 size={15} /> Delete all data
          </button>
        </div>
      </section>

      <section className="panel padded-panel settings-card privacy-card">
        <h2><ShieldCheck size={16} /> Privacy</h2>
        <p className="panel-subtitle">
          There are no accounts. Your workspace is linked to this browser with a cookie and kept for a year. Other visitors
          can't see your data. If you clear your browser cookies or use another device, you'll start with a fresh workspace,
          so export a CSV to keep a copy.
        </p>
      </section>

      {confirm && <ConfirmDialog {...confirm} onConfirm={confirm.action} onClose={() => setConfirm(null)} />}
    </>
  );
}
