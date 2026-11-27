import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, CircleHelp, Minus } from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  AXIS, COLORS, ChartTooltip, EmptyData, GRID, NEGATIVE, PageHeading, Panel, ScatterTooltip, strengthClass,
} from "../components.jsx";
import { navigate, useWorkspace } from "../context.js";
import { factorValue, naira, percent, signed } from "../format.js";

function explain(factor) {
  if (factor.strength === "None") {
    return `${factor.factor} shows almost no linear relationship with profit margin in your data.`;
  }
  const more = factor.correlation > 0 ? "higher" : "lower";
  return `${factor.strength} ${factor.direction} relationship: businesses with more ${factor.factor.toLowerCase()} tend to have ${more} profit margins.`;
}

function DirectionIcon({ factor }) {
  if (factor.strength === "None") return <Minus size={14} />;
  return factor.correlation > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />;
}

export default function FactorsPage() {
  const { data } = useWorkspace();
  const [selectedField, setSelectedField] = useState(data.factors[0]?.field);
  if (!data.summary.businesses) return <><PageHeading title="Profit factors" subtitle="Find out which factors move your margins." /><EmptyData /></>;

  const factor = data.factors.find((item) => item.field === selectedField) ?? data.factors[0];
  const quartiles = factor.quartiles.map((quarter) => ({
    ...quarter,
    range: `${factorValue(quarter.min, factor.unit, true)} – ${factorValue(quarter.max, factor.unit, true)}`,
  }));
  const spread = quartiles.length === 4 ? quartiles[3].avg_margin - quartiles[0].avg_margin : null;

  return (
    <>
      <PageHeading eyebrow="FACTOR ANALYSIS" title="Profit factors" subtitle="Which business characteristics are associated with higher or lower profit margins?" />

      <div className="chip-row" role="tablist" aria-label="Choose a factor">
        {data.factors.map((item) => (
          <button key={item.field} role="tab" aria-selected={item.field === factor.field} className={`chip ${item.field === factor.field ? "active" : ""}`} onClick={() => setSelectedField(item.field)}>
            {item.factor} <span className={`chip-value ${strengthClass(item)}`}>{signed(item.correlation)}</span>
          </button>
        ))}
      </div>

      <section className="factor-summary panel">
        <div>
          <span className="eyebrow">SELECTED FACTOR</span>
          <h2>{factor.factor}</h2>
          <p>{explain(factor)}</p>
        </div>
        <div className="factor-stats">
          <div><span>Correlation (r)</span><strong className={strengthClass(factor)}>{signed(factor.correlation)}</strong></div>
          <div><span>Strength</span><strong>{factor.strength}</strong></div>
          <div><span>Average value</span><strong>{factorValue(factor.average, factor.unit, true)}</strong></div>
          <div><span>Margin gap (top vs bottom 25%)</span><strong>{spread === null ? "—" : `${spread > 0 ? "+" : ""}${spread.toFixed(1)} pts`}</strong></div>
        </div>
      </section>

      <section className="chart-grid even">
        <Panel title={`${factor.factor} vs. profit margin`} subtitle="Each point is one business" info="Hover a point to see the business">
          <div className="chart-wrap h-280">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 12, right: 16, bottom: 2, left: 4 }}>
                <CartesianGrid stroke={GRID} />
                <XAxis type="number" dataKey={factor.field} name={factor.factor} tickFormatter={(v) => factorValue(v, factor.unit, true)} tickLine={false} axisLine={false} tick={AXIS} domain={["auto", "auto"]} />
                <YAxis type="number" dataKey="profit_margin" name="Profit margin" unit="%" tickLine={false} axisLine={false} tick={AXIS} width={44} />
                <ReferenceLine y={0} stroke="#cdd1df" />
                <Tooltip content={<ScatterTooltip factor={factor} />} cursor={{ strokeDasharray: "3 3" }} />
                <Scatter data={data.businesses} fill="#777dec" fillOpacity={0.72} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Average margin by quarter" subtitle={`Businesses split into four equal groups by ${factor.factor.toLowerCase()}`}>
          {quartiles.length ? (
            <div className="chart-wrap h-280">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={quartiles} margin={{ top: 22, right: 10, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke={GRID} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ ...AXIS, fontSize: 10 }} interval={0} />
                  <YAxis tickLine={false} axisLine={false} tick={AXIS} unit="%" width={40} />
                  <ReferenceLine y={0} stroke="#cdd1df" />
                  <Tooltip content={<ChartTooltip titleKey="range" formats={{ avg_margin: (v) => percent(v), avg_profit: (v) => naira(v) }} />} cursor={{ fill: "#f7f8fc" }} />
                  <Bar dataKey="avg_margin" name="Avg. margin" radius={[5, 5, 0, 0]} maxBarSize={48}>
                    <LabelList dataKey="avg_margin" position="top" formatter={(v) => percent(v)} style={{ fill: "#596075", fontSize: 11, fontWeight: 600 }} />
                    {quartiles.map((quarter, index) => <Cell key={quarter.label} fill={quarter.avg_margin < 0 ? NEGATIVE : COLORS[index]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="muted-text">Add at least four businesses to compare groups.</p>}
        </Panel>
      </section>

      <section className="panel data-panel">
        <div className="panel-heading data-panel-heading">
          <div><div className="panel-title-row"><h2>All factors ranked</h2></div>
            <p className="panel-subtitle">Ordered by strength of relationship with profit margin</p></div>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Factor</th><th className="num">Correlation</th><th>Strength</th><th className="num">Average</th><th className="num">Lowest 25% margin</th><th className="num">Highest 25% margin</th><th>What it means</th></tr></thead>
            <tbody>
              {data.factors.map((item) => (
                <tr key={item.field} className={`clickable-row ${item.field === factor.field ? "selected-row" : ""}`} onClick={() => setSelectedField(item.field)}>
                  <td><strong>{item.factor}</strong></td>
                  <td className="num"><span className={`strength-pill ${strengthClass(item)}`}><DirectionIcon factor={item} /> {signed(item.correlation)}</span></td>
                  <td>{item.strength}</td>
                  <td className="num">{factorValue(item.average, item.unit)}</td>
                  <td className="num">{item.quartiles.length ? percent(item.quartiles[0].avg_margin) : "—"}</td>
                  <td className="num">{item.quartiles.length ? percent(item.quartiles[item.quartiles.length - 1].avg_margin) : "—"}</td>
                  <td className="wrap-cell">{explain(item)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-footer"><span><CircleHelp size={13} /> r ranges from -1 to +1. Values near 0 mean no linear relationship. Correlation is not causation.</span>
          <button className="text-button" onClick={() => navigate("help")}>How to read this <span>→</span></button></div>
      </section>
    </>
  );
}
