import "./DashboardCharts.css";

import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import {
  ChartNoAxesCombined,
  Users,
} from "lucide-react";

function DashboardCharts({
  attendanceData = [],
  departmentData = [],
}) {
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

  const totalEmployees = departmentData.reduce(
    (total, department) =>
      total + department.value,
    0
  );

  const hasAttendance = attendanceData.some(
    (record) =>
      record.present > 0 ||
      record.absent > 0 ||
      record.onLeave > 0
  );

  return (
    <section className="ws-analytics">

      {/* Analytics Heading */}

      <div className="ws-analytics-heading">

        <h2>Dashboard Analytics</h2>

        <p>
          Workforce insights and employee statistics
        </p>

      </div>

      <div className="ws-charts-grid">

        {/* Attendance Bar Chart */}

        <div className="ws-chart-card">

          <h3>Attendance Overview</h3>

          <p>Current week employee attendance</p>

          {hasAttendance ? (

            <ResponsiveContainer
              width="100%"
              height={300}
            >

              <BarChart data={attendanceData}>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />

                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  domain={[0, "auto"]}
                  tickLine={false}
                  axisLine={false}
                />

                <Tooltip
                  cursor={{
                    fill: "#f1f5f9",
                  }}
                />

                <Legend />

                <Bar
                  dataKey="present"
                  name="Present"
                  fill="#0d9488"
                  radius={[5, 5, 0, 0]}
                  barSize={20}
                  isAnimationActive={false}
                />

                <Bar
                  dataKey="absent"
                  name="Absent"
                  fill="#fb7185"
                  radius={[5, 5, 0, 0]}
                  barSize={20}
                  isAnimationActive={false}
                />

                <Bar
                  dataKey="onLeave"
                  name="On Leave"
                  fill="#f59e0b"
                  radius={[5, 5, 0, 0]}
                  barSize={20}
                  isAnimationActive={false}
                />

              </BarChart>

            </ResponsiveContainer>

          ) : (

            <div className="ws-chart-empty">

              <ChartNoAxesCombined size={48} />

              <h4>No Attendance Records</h4>

              <p>
                Attendance data will appear when
                employees mark attendance or have
                approved leave.
              </p>

            </div>

          )}

        </div>

        {/* Department Doughnut Chart */}

        <div className="ws-chart-card">

          <h3>Department Distribution</h3>

          <p>Employees by department</p>

          {departmentData.length > 0 ? (

            <ResponsiveContainer
              width="100%"
              height={300}
            >

              <PieChart>

                <Pie
                  data={departmentData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={3}
                  isAnimationActive={false}
                >

                  {departmentData.map(
                    (entry, index) => (

                      <Cell
                        key={entry.name}
                        fill={
                          COLORS[
                            index % COLORS.length
                          ]
                        }
                      />

                    )
                  )}

                </Pie>

                <Tooltip />

                <Legend />

                <text
                  x="50%"
                  y="44%"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#102c36"
                  fontSize={26}
                  fontWeight={700}
                >
                  {totalEmployees}
                </text>

                <text
                  x="50%"
                  y="52%"
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize={12}
                >
                  Employees
                </text>

              </PieChart>

            </ResponsiveContainer>

          ) : (

            <div className="ws-chart-empty">

              <Users size={48} />

              <h4>No Employee Records</h4>

              <p>
                Add employees to view department
                distribution.
              </p>

            </div>

          )}

        </div>

      </div>

    </section>
  );
}

export default DashboardCharts;