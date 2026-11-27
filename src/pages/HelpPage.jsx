import { useState } from "react";
import { ChevronDown, Download, FileUp, Mail, Plus, Sparkles } from "lucide-react";
import { PageHeading } from "../components.jsx";
import { useWorkspace } from "../context.js";
import { CSV_TEMPLATE, downloadFile } from "../format.js";

const COLUMNS = [
  ["name", "Optional", "Business name, e.g. Sunrise Stores", "Also accepts: business_name, company"],
  ["industry", "Optional", "Sector, e.g. Retail. Blank values become “Other”", "Also accepts: sector"],
  ["revenue", "Required", "Annual revenue in Naira", "Also accepts: sales, turnover, income"],
  ["expenses", "Required", "Annual operating expenses in Naira", "Also accepts: costs, operating_expenses"],
  ["marketing_spend", "Optional", "Annual marketing / advertising spend in Naira", "Also accepts: marketing, advertising"],
  ["employees", "Optional", "Number of staff", "Also accepts: staff, team_size"],
  ["business_age", "Optional", "Years in operation", "Also accepts: age, years_in_business"],
];

const FAQ = [
  ["How is profit margin calculated?", "Net profit = revenue − expenses. Profit margin = net profit ÷ revenue × 100. A business with ₦10,000,000 revenue and ₦8,000,000 expenses has ₦2,000,000 profit and a 20% margin."],
  ["What does the correlation (r) mean?", "Pearson's r measures how closely a factor moves with profit margin, from −1 to +1. Positive values mean higher factor values tend to come with higher margins; negative values mean the opposite. Around ±0.1 is weak, ±0.3 moderate, ±0.5 strong and ±0.7 very strong."],
  ["Does a strong correlation mean the factor causes higher profit?", "No. Correlation shows an association in your data only. Other things (location, pricing, management, economic conditions) may explain both. Use the results to ask better questions, not as proof."],
  ["What are the quarter (25%) groups on the Profit factors page?", "Businesses are sorted by the selected factor and split into four equal groups. Comparing the average margin of the lowest and highest groups shows how margins change as the factor grows, even when the relationship isn't a straight line."],
  ["Which currency is used?", "Every amount is in Nigerian Naira (₦). When uploading, you can write values as 1250000, 1,250,000, ₦1,250,000, N1250000 or NGN 1,250,000 — the symbols and commas are removed automatically."],
  ["Do I need to sign up?", "No. Open the app, enter your details on “Analyse my business” and you get your results immediately. A private workspace is created for your browser automatically."],
  ["Who can see my data?", "Only you, in this browser. Each browser gets its own private workspace, and other visitors can't see it. Clearing cookies or switching devices starts a fresh workspace, so export a CSV (Settings → Export CSV) to keep a copy."],
  ["What is my business compared with?", "On “Analyse my business”, your figures are compared with a benchmark of 96 Nigerian small businesses across 8 industries. Once you've saved 10 or more of your own businesses, they are used as the benchmark instead."],
  ["What's the difference between Replace and Add when uploading?", "Replace deletes the businesses currently saved in your workspace and keeps only the rows in the new file. Add keeps your existing businesses and appends the new rows. A workspace can hold up to 5,000 businesses."],
];

export default function HelpPage() {
  const { openUpload, openBusiness, loadSample } = useWorkspace();
  const [open, setOpen] = useState(0);
  return (
    <>
      <PageHeading eyebrow="SUPPORT" title="Help & support" subtitle="Get your data in, understand the results and manage your team.">
        <button className="button button-secondary" onClick={() => downloadFile("profitly-template.csv", CSV_TEMPLATE)}><Download size={15} /> CSV template</button>
      </PageHeading>

      <section className="steps-grid">
        <article className="panel padded-panel step-card">
          <span className="step-number">1</span>
          <h2>Enter your details</h2>
          <p>Analyse one business instantly, or add many businesses (CSV upload, one by one, or sample data).</p>
          <div className="step-actions">
            <a className="text-button" href="#/assess">Analyse my business →</a>
            <button className="text-button" onClick={openUpload}><FileUp size={14} /> Upload CSV</button>
            <button className="text-button" onClick={() => openBusiness()}><Plus size={14} /> Add business</button>
            <button className="text-button" onClick={() => loadSample().catch(() => {})}><Sparkles size={14} /> Sample data</button>
          </div>
        </article>
        <article className="panel padded-panel step-card">
          <span className="step-number">2</span>
          <h2>Review the overview</h2>
          <p>See total revenue, profit and margins in Naira, plus automatically generated takeaways.</p>
          <div className="step-actions"><a className="text-button" href="#/overview">Go to overview →</a></div>
        </article>
        <article className="panel padded-panel step-card">
          <span className="step-number">3</span>
          <h2>Dig into the drivers</h2>
          <p>Compare factors and industries to find what's linked to stronger margins.</p>
          <div className="step-actions"><a className="text-button" href="#/factors">Profit factors →</a><a className="text-button" href="#/industries">Industry view →</a></div>
        </article>
      </section>

      <section className="panel data-panel">
        <div className="panel-heading data-panel-heading">
          <div><div className="panel-title-row"><h2>CSV format</h2></div>
            <p className="panel-subtitle">The first row must contain column headers. Column names are not case-sensitive. Max 5 MB / 5,000 rows.</p></div>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Column</th><th>Status</th><th>Description</th><th>Alternative names</th></tr></thead>
            <tbody>
              {COLUMNS.map(([column, status, description, aliases]) => (
                <tr key={column}>
                  <td><code>{column}</code></td>
                  <td><span className={`role-pill ${status === "Required" ? "role-owner" : "role-analyst"}`}>{status}</span></td>
                  <td className="wrap-cell">{description}</td>
                  <td className="wrap-cell muted">{aliases}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <pre className="code-sample">{CSV_TEMPLATE}</pre>
      </section>

      <section className="panel padded-panel faq">
        <h2>Frequently asked questions</h2>
        {FAQ.map(([question, answer], index) => (
          <div key={question} className={`faq-item ${open === index ? "open" : ""}`}>
            <button onClick={() => setOpen(open === index ? -1 : index)} aria-expanded={open === index}>
              {question} <ChevronDown size={16} />
            </button>
            {open === index && <p>{answer}</p>}
          </div>
        ))}
      </section>

      <section className="panel padded-panel contact-card">
        <div>
          <h2>Still need help?</h2>
          <p className="panel-subtitle">Email the support team with your organization name and a description of the issue.</p>
        </div>
        <a className="button button-primary" href="mailto:support@profitly.example?subject=Profitly%20support%20request"><Mail size={15} /> Contact support</a>
      </section>
    </>
  );
}
