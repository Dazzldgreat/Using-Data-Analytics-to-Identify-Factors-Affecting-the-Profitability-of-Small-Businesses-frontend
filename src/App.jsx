import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Calculator,
  Check,
  CircleHelp,
  Lightbulb,
  Menu,
  Settings,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { api } from "./api.js";
import { BusinessModal, UploadModal } from "./components.jsx";
import { PAGES, WorkspaceContext, navigate, useHashRoute } from "./context.js";
import { initials } from "./format.js";
import AssessPage from "./pages/AssessPage.jsx";
import BusinessesPage from "./pages/BusinessesPage.jsx";
import FactorsPage from "./pages/FactorsPage.jsx";
import HelpPage from "./pages/HelpPage.jsx";
import IndustriesPage from "./pages/IndustriesPage.jsx";
import OverviewPage from "./pages/OverviewPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";

const TODAY = new Intl.DateTimeFormat("en-NG", { weekday: "short", month: "short", day: "numeric" }).format(new Date());
const NAV = [
  { section: "START HERE", items: [{ page: "assess", icon: Calculator }] },
  { section: "ANALYZE", items: [
    { page: "overview", icon: BarChart3 },
    { page: "factors", icon: Sparkles },
    { page: "industries", icon: TrendingUp },
    { page: "businesses", icon: Wallet },
  ] },
  { section: "MANAGE", items: [{ page: "settings", icon: Settings }] },
];
const PAGE_COMPONENTS = {
  assess: AssessPage,
  overview: OverviewPage,
  factors: FactorsPage,
  industries: IndustriesPage,
  businesses: BusinessesPage,
  settings: SettingsPage,
  help: HelpPage,
};
const NEEDS_DATA = ["overview", "factors", "industries", "businesses"];

function Sidebar({ org, route, open, onClose, openUpload }) {
  return (
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="sidebar-top">
        <a className="brand" href="#/assess" onClick={onClose} aria-label="Profitly home">
          <span className="brand-mark"><BarChart3 size={21} strokeWidth={2.5} /></span>
          <span>profitly<span className="brand-period">.</span></span>
        </a>
        <button className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu"><X size={20} /></button>
      </div>

      <div className="workspace-label">YOUR WORKSPACE</div>
      <a className="workspace-switch" href="#/settings" onClick={onClose} title="Edit workspace details">
        <span className="workspace-avatar">{initials(org.name)}</span>
        <span className="workspace-copy"><strong>{org.name}</strong><small>{org.location || org.sector || "No sign-up needed"}</small></span>
        <Settings size={15} />
      </a>

      {NAV.map((group) => (
        <div key={group.section}>
          <div className="nav-section-label">{group.section}</div>
          <nav className="main-nav" aria-label={group.section}>
            {group.items.map(({ page, icon: Icon }) => (
              <a key={page} className={`nav-item ${route.page === page ? "active" : ""}`} href={`#/${page}`} onClick={onClose} aria-current={route.page === page ? "page" : undefined}>
                <Icon size={18} /> {PAGES[page]}
              </a>
            ))}
          </nav>
        </div>
      ))}

      <div className="sidebar-bottom">
        <div className="sidebar-tip">
          <span className="tip-icon"><Lightbulb size={17} /></span>
          <strong>Analysing many businesses?</strong>
          <p>Upload a CSV to see which factors drive profit across all of them.</p>
          <button onClick={() => { onClose(); openUpload(); }}>Upload a dataset <span>→</span></button>
        </div>
        <a className={`nav-item help-link ${route.page === "help" ? "active" : ""}`} href="#/help" onClick={onClose}><CircleHelp size={18} /> Help & support</a>
      </div>
    </aside>
  );
}

function App() {
  const route = useHashRoute();
  const [org, setOrg] = useState(null);
  const [startupError, setStartupError] = useState("");
  const [waking, setWaking] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [modal, setModal] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const noticeTimer = useRef(null);

  const notify = useCallback((message, type = "success") => {
    window.clearTimeout(noticeTimer.current);
    setNotice({ message, type });
    if (type === "success") noticeTimer.current = window.setTimeout(() => setNotice(null), 5000);
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api("analytics/"));
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const start = useCallback(async () => {
    setStartupError("");
    setWaking(false);
    // Free hosting plans put the API to sleep when idle; keep retrying for ~2 minutes while it wakes up.
    for (let attempt = 1; attempt <= 12; attempt += 1) {
      try {
        setOrg(await api("workspace/"));
        setWaking(false);
        loadAnalytics();
        return;
      } catch (error) {
        if (!error.retryable || attempt === 12) {
          setWaking(false);
          setStartupError(error.message);
          return;
        }
        setWaking(true);
        await new Promise((resolve) => { window.setTimeout(resolve, 5000); });
      }
    }
  }, [loadAnalytics]);

  useEffect(() => { start(); }, [start]);

  const applyResult = useCallback((payload) => {
    setData(payload);
    setOrg((current) => current && { ...current, businesses: payload.summary.businesses });
    if (payload.message) notify(payload.message);
    return payload;
  }, [notify]);

  const withNotice = useCallback(async (task) => {
    try {
      return await task();
    } catch (error) {
      notify(error.message, "error");
      throw error;
    }
  }, [notify]);

  const workspace = useMemo(() => ({
    org,
    setOrg,
    data,
    loading,
    notify,
    refresh: loadAnalytics,
    openUpload: () => setModal({ type: "upload" }),
    openBusiness: (business) => setModal({ type: "business", business }),
    uploadFile: async (file, mode) => {
      const form = new FormData();
      form.append("file", file);
      form.append("mode", mode);
      return applyResult(await api("upload/", { method: "POST", form }));
    },
    saveBusiness: async (id, values) => applyResult(await api(id ? `businesses/${id}/` : "businesses/", { method: id ? "PUT" : "POST", body: values })),
    deleteBusiness: (id) => withNotice(async () => applyResult(await api(`businesses/${id}/`, { method: "DELETE" }))),
    loadSample: () => withNotice(async () => applyResult(await api("sample/", { method: "POST" }))),
    clearData: () => withNotice(async () => applyResult(await api("businesses/clear/", { method: "POST" }))),
  }), [org, data, loading, notify, loadAnalytics, applyResult, withNotice]);

  if (!org) {
    return (
      <div className="loading-screen column">
        {startupError ? (
          <>
            <h2>Can't connect to the analysis server</h2>
            <p className="startup-error">{startupError}</p>
            <button className="button button-primary" onClick={start}>Try again</button>
          </>
        ) : waking ? (
          <>
            <span className="spinner" />
            <h2>Waking up the analysis server…</h2>
            <p>This can take up to a minute on the first visit. The page will load automatically.</p>
          </>
        ) : <><span className="spinner" /> Loading Profitly...</>}
      </div>
    );
  }

  const Page = PAGE_COMPONENTS[route.page];
  const waitingForData = NEEDS_DATA.includes(route.page) && !data;

  return (
    <WorkspaceContext.Provider value={workspace}>
      <div className="app-shell">
        <Sidebar org={org} route={route} open={menuOpen} onClose={() => setMenuOpen(false)} openUpload={workspace.openUpload} />
        {menuOpen && <div className="sidebar-overlay" onClick={() => setMenuOpen(false)} />}

        <main className="main-content">
          <header className="topbar">
            <div className="topbar-left">
              <button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
              <div className="breadcrumbs">
                <span className="crumb-org">{org.name}</span><span className="crumb-slash">/</span><strong>{PAGES[route.page]}</strong>
              </div>
            </div>
            <div className="topbar-actions">
              <span className="currency-chip" title="All amounts are shown in Nigerian Naira">₦ NGN</span>
              <span className="topbar-divider" />
              <span className="today-label">{TODAY}</span>
            </div>
          </header>

          {notice && (
            <div className={`notice notice-${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>
              {notice.type === "error" ? <X size={16} /> : <Check size={16} />}
              <span>{notice.message}</span>
              <button className="notice-dismiss" onClick={() => setNotice(null)} aria-label="Dismiss"><X size={15} /></button>
            </div>
          )}

          {waitingForData ? (
            loading ? <div className="loading-panel"><span className="spinner" /> Loading your profitability data...</div>
              : <div className="empty-state panel"><h2>Could not load your data</h2><p>Check that the backend is running, then try again.</p>
                <button className="button button-primary" onClick={loadAnalytics}>Try again</button></div>
          ) : (
            <Page params={route.params} />
          )}

          <footer className="page-footer">
            <span>Profitly Analytics · All figures in Nigerian Naira (₦)</span>
            <span>Insights are based on the data provided and should not be treated as financial advice.</span>
          </footer>
        </main>

        {modal?.type === "upload" && <UploadModal onClose={() => setModal(null)} />}
        {modal?.type === "business" && <BusinessModal business={modal.business} onClose={() => setModal(null)} />}
      </div>
    </WorkspaceContext.Provider>
  );
}

export default App;
