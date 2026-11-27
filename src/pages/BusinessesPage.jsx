import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, FileUp, Pencil, Plus, Search, Sparkles, Trash2, X,
} from "lucide-react";
import { ConfirmDialog, EmptyData, PageHeading } from "../components.jsx";
import { useWorkspace } from "../context.js";
import { downloadFile, naira, number, percent, toCsv } from "../format.js";

const PAGE_SIZE = 15;
const COLUMNS = [
  { key: "name", label: "Business" },
  { key: "industry", label: "Industry" },
  { key: "revenue", label: "Revenue", num: true },
  { key: "expenses", label: "Expenses", num: true },
  { key: "profit", label: "Net profit", num: true },
  { key: "profit_margin", label: "Margin", num: true },
  { key: "marketing_spend", label: "Marketing", num: true },
  { key: "employees", label: "Team", num: true },
  { key: "business_age", label: "Age (yrs)", num: true },
];
const EXPORT_COLUMNS = [
  { key: "name", label: "name" }, { key: "industry", label: "industry" },
  { key: "revenue", label: "revenue" }, { key: "expenses", label: "expenses" },
  { key: "profit", label: "profit" }, { key: "profit_margin", label: "profit_margin" },
  { key: "marketing_spend", label: "marketing_spend" }, { key: "employees", label: "employees" },
  { key: "business_age", label: "business_age" },
];

export default function BusinessesPage({ params }) {
  const { data, org, openUpload, openBusiness, deleteBusiness, clearData, loadSample } = useWorkspace();
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState(params.industry ?? "");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState({ key: "profit", dir: "desc" });
  const [page, setPage] = useState(1);
  const [confirm, setConfirm] = useState(null);
  const canManage = true;

  useEffect(() => setIndustry(params.industry ?? ""), [params.industry]);
  useEffect(() => setPage(1), [search, industry, status, sort]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.businesses
      .filter((row) => !industry || row.industry === industry)
      .filter((row) => status === "all" || (status === "loss" ? row.profit < 0 : row.profit >= 0))
      .filter((row) => !term || `${row.name} ${row.industry}`.toLowerCase().includes(term))
      .sort((a, b) => {
        const av = a[sort.key];
        const bv = b[sort.key];
        const result = typeof av === "string" ? av.localeCompare(bv) : av - bv;
        return sort.dir === "asc" ? result : -result;
      });
  }, [data.businesses, search, industry, status, sort]);

  if (!data.summary.businesses) {
    return <><PageHeading eyebrow="DATA" title="Business data" subtitle="Manage the businesses in your analysis." /><EmptyData /></>;
  }

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const totals = filtered.reduce((acc, row) => ({ revenue: acc.revenue + row.revenue, profit: acc.profit + row.profit }), { revenue: 0, profit: 0 });
  const toggleSort = (key) => setSort((value) => ({ key, dir: value.key === key && value.dir === "desc" ? "asc" : "desc" }));
  const filtersActive = search || industry || status !== "all";

  function exportCsv() {
    const slug = org.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    downloadFile(`${slug || "profitly"}-businesses.csv`, toCsv(filtered, EXPORT_COLUMNS));
  }

  return (
    <>
      <PageHeading eyebrow="DATA" title="Business data" subtitle="Add, edit, import and export the businesses in your analysis.">
        <button className="button button-secondary" onClick={exportCsv}><Download size={15} /> Export CSV</button>
        <button className="button button-secondary" onClick={openUpload}><FileUp size={15} /> Upload CSV</button>
        <button className="button button-primary" onClick={() => openBusiness()}><Plus size={15} /> Add business</button>
      </PageHeading>

      <section className="panel data-panel">
        <div className="panel-heading data-panel-heading">
          <div><div className="panel-title-row"><h2>Business performance</h2><span className="row-count">{number(filtered.length)}</span></div>
            <p className="panel-subtitle">Filtered: {naira(totals.revenue)} revenue · <span className={totals.profit < 0 ? "negative-value" : "positive-value"}>{naira(totals.profit)}</span> profit</p></div>
          <div className="table-actions">
            <label className="search-field"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or industry" aria-label="Search businesses" /></label>
            <select className="select" value={industry} onChange={(event) => setIndustry(event.target.value)} aria-label="Filter by industry">
              <option value="">All industries</option>
              {data.industries.map((item) => <option key={item.industry} value={item.industry}>{item.industry}</option>)}
            </select>
            <select className="select" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by profitability">
              <option value="all">All businesses</option>
              <option value="profit">Profitable</option>
              <option value="loss">Loss-making</option>
            </select>
            {filtersActive && <button className="button button-ghost" onClick={() => { setSearch(""); setIndustry(""); setStatus("all"); }}><X size={14} /> Clear</button>}
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column.key} className={column.num ? "num" : ""}>
                    <button className="sort-button" onClick={() => toggleSort(column.key)}>
                      {column.label}{sort.key === column.key && (sort.dir === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                    </button>
                  </th>
                ))}
                <th className="num">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((business, index) => (
                <tr key={business.id}>
                  <td><div className="cell-flex"><span className={`industry-avatar industry-avatar-${index % 5}`}>{(business.name || business.industry).slice(0, 1).toUpperCase()}</span><strong>{business.name || `Business #${business.id}`}</strong></div></td>
                  <td>{business.industry}</td>
                  <td className="num">{naira(business.revenue)}</td>
                  <td className="num">{naira(business.expenses)}</td>
                  <td className={`num ${business.profit >= 0 ? "positive-value" : "negative-value"}`}>{naira(business.profit)}</td>
                  <td className="num"><span className={`margin-pill ${business.profit_margin < 0 ? "margin-negative" : ""}`}>{percent(business.profit_margin)}</span></td>
                  <td className="num">{naira(business.marketing_spend)}</td>
                  <td className="num">{number(business.employees)}</td>
                  <td className="num">{number(business.business_age, 1)}</td>
                  <td className="num">
                    <div className="row-actions">
                      <button className="icon-button" onClick={() => openBusiness(business)} aria-label={`Edit ${business.name || "business"}`} title="Edit"><Pencil size={15} /></button>
                      <button className="icon-button danger" aria-label={`Delete ${business.name || "business"}`} title="Delete"
                        onClick={() => setConfirm({ title: "Delete business?", message: `${business.name || "This business"} will be permanently removed from ${org.name}.`, confirmLabel: "Delete", action: () => deleteBusiness(business.id) })}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && <tr><td className="empty-row" colSpan={COLUMNS.length + 1}>No businesses match your filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>Showing {filtered.length ? (current - 1) * PAGE_SIZE + 1 : 0}–{Math.min(current * PAGE_SIZE, filtered.length)} of {number(filtered.length)} businesses</span>
          <div className="pagination">
            <button className="icon-button" disabled={current <= 1} onClick={() => setPage(current - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
            <span>Page {current} of {pages}</span>
            <button className="icon-button" disabled={current >= pages} onClick={() => setPage(current + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
          </div>
        </div>
      </section>

      <section className="panel padded-panel data-tools">
        <div>
          <h2>Dataset tools</h2>
          <p className="panel-subtitle">Reset your workspace with sample data or remove every record.</p>
        </div>
        <div className="heading-actions">
          <button className="button button-secondary" onClick={() => setConfirm({ title: "Load sample data?", message: "This replaces all current businesses with 96 sample Nigerian SMEs (values in Naira).", confirmLabel: "Load sample", action: loadSample })}>
            <Sparkles size={15} /> Load sample data
          </button>
          {canManage && (
            <button className="button button-danger-outline" onClick={() => setConfirm({ title: "Delete all businesses?", message: `All ${number(data.summary.businesses)} businesses in ${org.name} will be permanently deleted. Export a CSV first if you need a copy.`, confirmLabel: "Delete all", danger: true, action: clearData })}>
              <Trash2 size={15} /> Delete all data
            </button>
          )}
        </div>
      </section>

      {confirm && <ConfirmDialog {...confirm} danger={confirm.danger ?? confirm.confirmLabel === "Delete"} onConfirm={confirm.action} onClose={() => setConfirm(null)} />}
    </>
  );
}
