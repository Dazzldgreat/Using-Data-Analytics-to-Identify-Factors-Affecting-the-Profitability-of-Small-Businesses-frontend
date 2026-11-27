import { AlertTriangle, BarChart3, CircleHelp, FileUp, Plus, Sparkles, TrendingUp, Wallet } from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  AXIS, COLORS, ChartTooltip, EmptyData, GRID, INDUSTRY_AXIS, MetricCard, NEGATIVE, PageHeading, Panel, ScatterTooltip,
} from "../components.jsx";
import { navigate, useWorkspace } from "../context.js";
import { factorValue, naira, nairaCompact, number, percent, signed } from "../format.js";

export default function OverviewPage() {
  const { data, org, openUpload, openBusiness } = useWorkspace();
  const summary = data.summary;
  const hasData = summary.businesses > 0;
  const topFactor = data.factors[0];
  const topBusinesses = [...data.businesses].sort((a, b) => b.profit - a.profit).slice(0, 5);

  return (
    <>
      <PageHeading title="Profitability overview" subtitle={`Understand what's driving profit across ${org.name}.`}>
        <button className="button button-secondary" onClick={() => openBusiness()}><Plus size={15} /> Add business</button>
        <button className="button button-primary" onClick={openUpload}><FileUp size={15} /> Upload data</button>
      </PageHeading>

      {!hasData ? <EmptyData /> : (
        <>
          <div className="data-note"><Sparkles size={14} /> {number(summary.businesses)} businesses across {summary.industries} industries <span className="note-separator">·</span> All figures in Naira</div>
          <section className="metrics-grid" aria-label="Key metrics">
            <MetricCard label="Total revenue" value={nairaCompact(summary.total_revenue)} note={naira(summary.total_revenue)} icon={Wallet} tone="violet" />
            <MetricCard label="Total net profit" value={nairaCompact(summary.total_profit)} note={`Expenses: ${nairaCompact(summary.total_expenses)}`} icon={TrendingUp} tone="green" />
            <MetricCard label="Average profit margin" value={percent(summary.average_profit_margin)} note={`Median ${percent(summary.median_profit_margin)}`} icon={BarChart3} tone="amber" />
            <MetricCard label="Loss-making businesses" value={`${number(summary.loss_making)} / ${number(summary.businesses)}`} note={`${number(summary.profitable)} businesses are profitable`} icon={AlertTriangle} tone="red" />
          </section>

          <section className="chart-grid">
            <Panel title="What affects profitability?" subtitle="How business factors relate to profit margin (Pearson r)" info="Pearson correlation with business profit margin"
              actions={<button className="text-button" onClick={() => navigate("factors")}>Explore factors <span>→</span></button>}>
              <div className="chart-wrap h-230">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.factors} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }} barCategoryGap={14}>
                    <CartesianGrid horizontal={false} stroke={GRID} />
                    <XAxis type="number" domain={[-1, 1]} ticks={[-1, -0.5, 0, 0.5, 1]} tickLine={false} axisLine={false} tick={AXIS} />
                    <YAxis type="category" dataKey="factor" width={132} tickLine={false} axisLine={false} tick={{ ...AXIS, fill: "#596075", fontWeight: 500 }} />
                    <ReferenceLine x={0} stroke="#cdd1df" />
                    <Tooltip content={<ChartTooltip formats={{ correlation: (v) => signed(v) }} />} cursor={{ fill: "#f7f8fc" }} />
                    <Bar dataKey="correlation" name="Correlation" radius={[4, 4, 4, 4]} maxBarSize={20} onClick={() => navigate("factors")} className="clickable">
                      {data.factors.map((factor, index) => <Cell key={factor.field} fill={factor.correlation < 0 ? NEGATIVE : COLORS[index % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="chart-footnote"><span className="legend-dot positive" /> Positive <span className="legend-dot negative" /> Negative <span className="footnote-hint">Closer to ±1 = stronger relationship</span></div>
            </Panel>

            <Panel title={`${topFactor.factor} vs. margin`} subtitle="Strongest factor · each point is one business" info="Each dot represents one business"
              actions={<span className="chart-count">{number(summary.businesses)} businesses</span>}>
              <div className="chart-wrap h-230">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 12, right: 16, bottom: 2, left: 4 }}>
                    <CartesianGrid stroke={GRID} />
                    <XAxis type="number" dataKey={topFactor.field} name={topFactor.factor} tickFormatter={(v) => factorValue(v, topFactor.unit, true)} tickLine={false} axisLine={false} tick={AXIS} domain={["auto", "auto"]} />
                    <YAxis type="number" dataKey="profit_margin" name="Profit margin" unit="%" tickLine={false} axisLine={false} tick={AXIS} width={44} />
                    <ReferenceLine y={0} stroke="#cdd1df" />
                    <Tooltip content={<ScatterTooltip factor={topFactor} />} cursor={{ strokeDasharray: "3 3" }} />
                    <Scatter data={data.businesses} fill="#777dec" fillOpacity={0.72} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              <div className="scatter-footer">
                <span className={`correlation-pill ${topFactor.correlation < 0 ? "correlation-negative" : ""}`}>r = {signed(topFactor.correlation)}</span>
                <span>{topFactor.strength} {topFactor.direction} relationship</span>
                <span className="scatter-footer-hint">Correlation, not causation</span>
              </div>
            </Panel>

            <Panel title="Profitability by industry" subtitle="Average profit margin across sectors" info="Average profit margin grouped by industry"
              actions={<button className="text-button" onClick={() => navigate("industries")}>Industry view <span>→</span></button>}>
              <div className="chart-wrap h-250 grow">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.industries} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                    <CartesianGrid vertical={false} stroke={GRID} />
                    <XAxis dataKey="industry" {...INDUSTRY_AXIS} />
                    <YAxis tickLine={false} axisLine={false} tick={AXIS} unit="%" width={40} />
                    <Tooltip content={<ChartTooltip formats={{ avg_margin: (v) => percent(v) }} />} cursor={{ fill: "#f7f8fc" }} />
                    <Bar dataKey="avg_margin" name="Avg. margin" radius={[5, 5, 0, 0]} maxBarSize={36} className="clickable"
                      onClick={(entry) => navigate("businesses", { industry: entry.payload?.industry ?? entry.industry })}>
                      {data.industries.map((entry, index) => <Cell key={entry.industry} fill={entry.avg_margin < 0 ? NEGATIVE : COLORS[index % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel title="Key takeaways" subtitle="Highlights from your current dataset" actions={<span className="ai-chip"><Sparkles size={11} /> DATA INSIGHTS</span>}>
              <div className="insights-list">
                {data.insights.map((insight, index) => (
                  <div className="insight-item" key={insight}>
                    <span className={`insight-number insight-number-${index % 3}`}>{String(index + 1).padStart(2, "0")}</span>
                    <p>{insight}</p>
                  </div>
                ))}
              </div>
              <div className="insights-caveat"><CircleHelp size={14} /> Correlations show associations, not proof of cause.</div>
            </Panel>
          </section>

          <section className="panel data-panel">
            <div className="panel-heading data-panel-heading">
              <div><div className="panel-title-row"><h2>Most profitable businesses</h2></div>
                <p className="panel-subtitle">Top five by net profit</p></div>
              <button className="text-button" onClick={() => navigate("businesses")}>View all business data <span>→</span></button>
            </div>
            <div className="table-scroll">
              <table>
                <thead><tr><th>Business</th><th>Industry</th><th className="num">Revenue</th><th className="num">Net profit</th><th className="num">Margin</th></tr></thead>
                <tbody>
                  {topBusinesses.map((business, index) => (
                    <tr key={business.id}>
                      <td><div className="cell-flex"><span className={`industry-avatar industry-avatar-${index % 5}`}>{(business.name || business.industry).slice(0, 1)}</span><strong>{business.name || `Business #${business.id}`}</strong></div></td>
                      <td>{business.industry}</td>
                      <td className="num">{naira(business.revenue)}</td>
                      <td className={`num ${business.profit >= 0 ? "positive-value" : "negative-value"}`}>{naira(business.profit)}</td>
                      <td className="num"><span className={`margin-pill ${business.profit_margin < 0 ? "margin-negative" : ""}`}>{percent(business.profit_margin)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
