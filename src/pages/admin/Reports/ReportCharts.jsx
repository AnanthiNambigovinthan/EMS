import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts";

import {
  getDepartmentAnalytics,
  getAttendanceTrend,
} from "../../../data/attendanceAnalytics";

import "./ReportCharts.css";

function ReportCharts({ performance, summary }) {
  const departmentData =
    getDepartmentAnalytics(performance);

  const trendData = getAttendanceTrend(performance);

  const attendanceData = [
    {
      name: "Present",
      value: summary.presentDays,
      color: "#16a34a",
    },
    {
      name: "Recorded Absent",
      value: summary.absentDays,
      color: "#dc2626",
    },
    {
      name: "On Leave",
      value: summary.leaveDays,
      color: "#d97706",
    },
  ].filter((item) => item.value > 0);

  const totalRecords = attendanceData.reduce(
    (total, item) => total + item.value,
    0
  );

  const formatChartDate = (date) => {
    return new Date(
      `${date}T00:00:00`
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });
  };

  const EmptyChart = () => (
    <div className="ws-report-chart-empty">
      No attendance records for this period
    </div>
  );

  return (
    <div className="ws-report-charts">

      {/* Attendance Trend */}

      <div className="ws-report-chart-card full-width">
        <h3>Attendance Trend</h3>

        <p>Recorded daily employee attendance</p>

        {trendData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={trendData}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />

              <XAxis
                dataKey="date"
                tickFormatter={formatChartDate}
                tick={{ fontSize: 12 }}
              />

              <YAxis allowDecimals={false} />

              <Tooltip
                labelFormatter={formatChartDate}
              />

              <Legend />

              <Bar
                dataKey="present"
                name="Present"
                fill="#0d9488"
                radius={[4, 4, 0, 0]}
              />

              <Bar
                dataKey="absent"
                name="Recorded Absent"
                fill="#ef4444"
                radius={[4, 4, 0, 0]}
              />

              <Bar
                dataKey="onLeave"
                name="On Leave"
                fill="#f59e0b"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyChart />
        )}
      </div>

      {/* Attendance Distribution */}

      <div className="ws-report-chart-card">
        <h3>Attendance Distribution</h3>

        <p>Breakdown of recorded attendance days</p>

        {totalRecords > 0 ? (
          <>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={attendanceData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={3}
                >
                  {attendanceData.map((item) => (
                    <Cell
                      key={item.name}
                      fill={item.color}
                    />
                  ))}
                </Pie>

                <Tooltip />

                <text
                  x="50%"
                  y="47%"
                  textAnchor="middle"
                  fill="#102c36"
                  fontSize={26}
                  fontWeight={700}
                >
                  {totalRecords}
                </text>

                <text
                  x="50%"
                  y="56%"
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize={12}
                >
                  Recorded Days
                </text>
              </PieChart>
            </ResponsiveContainer>

            <div className="ws-report-chart-legend">
              {attendanceData.map((item) => (
                <div
                  className="ws-report-legend-item"
                  key={item.name}
                >
                  <span
                    style={{ background: item.color }}
                  />

                  {item.name}: {item.value}
                </div>
              ))}
            </div>
          </>
        ) : (
          <EmptyChart />
        )}
      </div>

      {/* Department Working Hours */}

      <div className="ws-report-chart-card">
        <h3>Department-wise Working Hours</h3>

        <p>Total working hours by department</p>

        {departmentData.some(
          (item) => item.presentDays > 0
        ) ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={departmentData}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />

              <XAxis
                dataKey="department"
                tick={{ fontSize: 12 }}
              />

              <YAxis />

              <Tooltip
                formatter={(value) => [
                  `${value} hours`,
                  "Working Hours",
                ]}
              />

              <Bar
                dataKey="workingHours"
                fill="#0d9488"
                radius={[5, 5, 0, 0]}
                maxBarSize={45}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyChart />
        )}
      </div>

      {/* Working Hours Trend */}

      <div className="ws-report-chart-card full-width">
        <h3>Working Hours Trend</h3>

        <p>Total workforce working hours by date</p>

        {trendData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trendData}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
              />

              <XAxis
                dataKey="date"
                tickFormatter={formatChartDate}
                tick={{ fontSize: 12 }}
              />

              <YAxis />

              <Tooltip
                labelFormatter={formatChartDate}
                formatter={(value) => [
                  `${value} hours`,
                  "Working Hours",
                ]}
              />

              <Legend />

              <Line
                type="monotone"
                dataKey="workingHours"
                name="Working Hours"
                stroke="#0d9488"
                strokeWidth={3}
                dot={{ r: 4 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <EmptyChart />
        )}
      </div>

    </div>
  );
}

export default ReportCharts;