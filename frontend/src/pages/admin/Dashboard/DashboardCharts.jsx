import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartNoAxesCombined } from "lucide-react";

import "./DashboardCharts.css";

const COLORS = [
  "#0d9488",
  "#38bdf8",
  "#f59e0b",
  "#8b5cf6",
  "#94a3b8",
  "#ec4899",
  "#6366f1",
  "#84cc16",
];

function EmptyChart({ title, message }) {
  return (
    <div className="ws-chart-empty">
      <ChartNoAxesCombined size={42} />
      <h4>{title}</h4>
      <p>{message}</p>
    </div>
  );
}

function DistributionChart({
  title,
  subtitle,
  data,
  kind = "pie",
  valueName = "Count",
  unit = "",
}) {
  return (
    <div className="ws-chart-card">
      <h3>{title}</h3>
      <p>{subtitle}</p>
      {!data?.length ? (
        <EmptyChart
          title="No Data"
          message="Statistics will appear when records are available."
        />
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          {kind === "bar" ? (
            <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <YAxis
                allowDecimals={unit !== ""}
                tickLine={false}
                axisLine={false}
                unit={unit}
              />
              <Tooltip formatter={(value) => [`${value}${unit}`, valueName]} />
              <Bar dataKey="value" name={valueName} fill="#0d9488" radius={[5, 5, 0, 0]}>
                {data.map((entry, index) => (
                  <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="48%"
                innerRadius={58}
                outerRadius={90}
                paddingAngle={2}
                isAnimationActive={false}
              >
                {data.map((entry, index) => (
                  <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          )}
        </ResponsiveContainer>
      )}
    </div>
  );
}

function DashboardCharts({
  attendanceWeekly = [],
  attendanceMonthly = [],
  departmentData = [],
  employmentTypeData = [],
  projectStatusData = [],
  projectCompletionData = [],
  taskPriorityData = [],
}) {
  const hasWeeklyAttendance = attendanceWeekly.some(
    (point) =>
      point.present > 0 ||
      point.absent > 0 ||
      point.late > 0 ||
      point.halfDay > 0 ||
      point.onLeave > 0 ||
      point.notMarked > 0
  );
  const hasMonthlyRates = attendanceMonthly.some(
    (point) => point.attendancePercentage !== null
  );
  const completionData = projectCompletionData
    .filter((project) => project.completionPercentage !== null)
    .map((project) => ({
      name: project.name,
      value: project.completionPercentage,
    }));

  return (
    <section className="ws-analytics">
      <div className="ws-analytics-heading">
        <h2>Dashboard Analytics</h2>
        <p>Attendance, workforce, project and task insights</p>
      </div>

      <div className="ws-charts-grid">
        <div className="ws-chart-card">
          <h3>Weekly Attendance Overview</h3>
          <p>Policy-based daily employee status for the last seven days</p>
          {!hasWeeklyAttendance ? (
            <EmptyChart
              title="No Attendance Records"
              message="Attendance trends will appear when attendance records or scheduled-day statuses exist."
            />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={attendanceWeekly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} domain={[0, "auto"]} tickLine={false} axisLine={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="present" name="Present" fill="#0d9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="late" name="Late" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="halfDay" name="Half Day" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="absent" name="Absent" fill="#fb7185" radius={[4, 4, 0, 0]} />
                <Bar dataKey="onLeave" name="On Leave" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="notMarked" name="Not Marked" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="ws-chart-card">
          <h3>Monthly Attendance Rate</h3>
          <p>Last six months · provisional until holiday calendar support</p>
          {!hasMonthlyRates ? (
            <EmptyChart
              title="Rate Not Available"
              message="A rate appears after attendance data is recorded."
            />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={attendanceMonthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} unit="%" tickLine={false} axisLine={false} />
                <Tooltip formatter={(value) => [`${value}%`, "Attendance"]} />
                <Line
                  type="monotone"
                  dataKey="attendancePercentage"
                  name="Attendance"
                  stroke="#0d9488"
                  strokeWidth={3}
                  connectNulls={false}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <DistributionChart
          title="Department Distribution"
          subtitle="Employees by department"
          data={departmentData}
        />
        <DistributionChart
          title="Employment Type"
          subtitle="Employees by employment type"
          data={employmentTypeData}
        />
        <DistributionChart
          title="Project Status"
          subtitle="Projects by current status"
          data={projectStatusData}
        />
        <DistributionChart
          title="Task Priority"
          subtitle="Non-deleted task counts"
          data={taskPriorityData}
          kind="bar"
          valueName="Tasks"
        />
        <DistributionChart
          title="Project Task Completion"
          subtitle="Completed tasks as a share of each project's non-deleted tasks"
          data={completionData}
          kind="bar"
          valueName="Completion"
          unit="%"
        />
      </div>
    </section>
  );
}

export default DashboardCharts;
