import { useState } from "react";
import { ArrowDown, ArrowUp, Download } from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { AXIS, COLORS, ChartTooltip, EmptyData, GRID, INDUSTRY_AXIS, NEGATIVE, PageHeading, Panel } from "../components.jsx";
import { navigate, useWorkspace } from "../context.js";
import { downloadFile, naira, nairaCompact, number, percent, toCsv } from "../format.js";

const COLUMNS = [
  { key: "industry", label: "Industry" },
  { key: "businesses", label: "Businesses", num: true, format: number },
  { key: "revenue", label: "Total revenue", num: true, format: naira },
  { key: "profit", label: "Total profit", num: true, format: naira },
  { key: "avg_revenue", label: "Avg. revenue", num: true, format: naira },
  { key: "avg_profit", label: "Avg. profit", num: true, format: naira },
  { key: "avg_margin", label: "Avg. margin", num: true, format: percent },
  { key: "revenue_share", label: "Revenue share", num: true, format: percent },
  { key: "loss_making", label: "Loss-making", num: true, format: number },
];

export default function IndustriesPage() {
  const { data } = useWorkspace();
  const [sort, setSort] = useState({ key: "avg_margin", dir: "desc" });
  if (!data.summary.businesses) return <><PageHeading title="Industry view" subtitle="Compare profitability across sectors." /><EmptyData /></>;

  const industries = [...data.industries].sort((a, b) => {
    const av = a[sort.key];
    const bv = b[sort.key];
    const result = typeof av === "string" ? av.localeCompare(bv) : av - bv;
    return sort.dir === "asc" ? result : -result;
  });
  const best = data.industries[0];
  const worst = data.industries[data.industries.length - 1];
  const largest = [...data.industries].sort((a, b) => b.revenue - a.revenue)[0];
  const toggleSort = (key) => setSort((current) => ({ key, dir: current.key === key && current.dir === "desc" ? "asc" : "desc" }));

  function exportCsv() {
    downloadFile("industry-summary.csv", toCsv(industries, COLUMNS.concat([
      { key: "best_margin", label: "Best margin" }, { key: "worst_margin", label: "Worst margin" },
    ])));
  }

  return (
    <>
      <PageHeading eyebrow="SECTOR COMPARISON" title="Industry view" subtitle="Compare revenue, profit and margins across the sectors in your data.">
        <button className="button button-secondary" onClick={exportCsv}><Download size={15} /> Export summary</button>
      </PageHeading>

      <section className="highlight-grid">
        <article className="highlight-card good"><span>Most profitable sector</span><strong>{best.industry}</strong><small>{percent(best.avg_margin)} average margin · {best.businesses} businesses</small></article>
        <article className="highlight-card warn"><span>Least profitable sector</span><strong>{worst.industry}</strong><small>{percent(worst.avg_margin)} average margin · {worst.businesses} businesses</small></article>
        <article className="highlight-card info"><span>Largest by revenue</span><strong>{largest.industry}</strong><small>{nairaCompact(largest.revenue)} · {percent(largest.revenue_share)} of all revenue</small></article>
      </section>

      <section className="chart-grid">
        <Panel title="Average margin and profit by industry" subtitle="Click a bar to see that industry's businesses">
          <div className="chart-wrap h-280">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.industries} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="industry" {...INDUSTRY_AXIS} />
                <YAxis tickLine={false} axisLine={false} tick={AXIS} unit="%" width={40} />
                <ReferenceLine y={0} stroke="#cdd1df" />
                <Tooltip content={<ChartTooltip formats={{ avg_margin: (v) => percent(v) }} />} cursor={{ fill: "#f7f8fc" }} />
                <Bar dataKey="avg_margin" name="Avg. margin" radius={[5, 5, 0, 0]} maxBarSize={40} className="clickable"
                  onClick={(entry) => navigate("businesses", { industry: entry.payload?.industry ?? entry.industry })}>
                  {data.industries.map((entry, index) => <Cell key={entry.industry} fill={entry.avg_margin < 0 ? NEGATIVE : COLORS[index % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Share of total revenue" subtitle={`${nairaCompact(data.summary.total_revenue)} across ${data.summary.industries} industries`}>
          <div className="chart-wrap h-280">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.industries} dataKey="revenue" nameKey="industry" innerRadius="52%" outerRadius="80%" paddingAngle={2} stroke="none">
                  {data.industries.map((entry, index) => <Cell key={entry.industry} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip content={<ChartTooltip titleKey="industry" formats={{ revenue: (v) => naira(v) }} />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: "#65697b" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </section>

      <section className="panel data-panel">
        <div className="panel-heading data-panel-heading">
          <div><div className="panel-title-row"><h2>Industry breakdown</h2><span className="row-count">{industries.length}</span></div>
            <p className="panel-subtitle">Click a column to sort · click a row to view businesses</p></div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>{COLUMNS.map((column) => (
                <th key={column.key} className={column.num ? "num" : ""}>
                  <button className="sort-button" onClick={() => toggleSort(column.key)}>
                    {column.label}{sort.key === column.key && (sort.dir === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                  </button>
                </th>
              ))}</tr>
            </thead>
            <tbody>
              {industries.map((row, index) => (
                <tr key={row.industry} className="clickable-row" onClick={() => navigate("businesses", { industry: row.industry })}>
                  <td><div className="cell-flex"><span className={`industry-avatar industry-avatar-${index % 5}`}>{row.industry.slice(0, 1)}</span><strong>{row.industry}</strong></div></td>
                  {COLUMNS.slice(1).map((column) => (
                    <td key={column.key} className={`num ${column.key === "profit" || column.key === "avg_profit" ? (row[column.key] >= 0 ? "positive-value" : "negative-value") : ""}`}>
                      {column.key === "avg_margin"
                        ? <span className={`margin-pill ${row.avg_margin < 0 ? "margin-negative" : ""}`}>{percent(row.avg_margin)}</span>
                        : column.format(row[column.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-footer"><span>{data.summary.industries} industries · {number(data.summary.businesses)} businesses</span></div>
      </section>
    </>
  );
}
