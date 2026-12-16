import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartNoAxesCombined } from "lucide-react";

import "../Dashboard/DashboardCharts.css";

function ReportCharts({ charts = [] }) {
  if (!charts.length) return null;

  return (
    <section className="ws-analytics">
      <div className="ws-analytics-heading">
        <h2>Report Analytics</h2>
        <p>Charts reflect the selected report filters</p>
      </div>
      <div className="ws-charts-grid">
        {charts.map((chart) => (
          <div className="ws-chart-card" key={chart.title}>
            <h3>{chart.title}</h3>
            {chart.items.length ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chart.items} margin={{ bottom: 20 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                    angle={chart.items.length > 6 ? -25 : 0}
                    textAnchor={chart.items.length > 6 ? "end" : "middle"}
                  />
                  <YAxis
                    allowDecimals={false}
                    domain={[0, "auto"]}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="value"
                    name={chart.title}
                    fill="#0d9488"
                    radius={[5, 5, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="ws-report-chart-empty">
                <ChartNoAxesCombined size={42} />
                <h4>No report data</h4>
                <p>No values match the selected filters.</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export default ReportCharts;
