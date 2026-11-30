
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

function DashboardCharts() {
  const attendanceData = [
    { day: "Mon", present: 105, absent: 8 },
    { day: "Tue", present: 112, absent: 4 },
    { day: "Wed", present: 98, absent: 12 },
    { day: "Thu", present: 115, absent: 3 },
    { day: "Fri", present: 108, absent: 4 },
  ];

  const departmentData = [
    { name: "IT", value: 45 },
    { name: "HR", value: 15 },
    { name: "Finance", value: 20 },
    { name: "Sales", value: 25 },
    { name: "Operations", value: 15 },
  ];

  const COLORS = [
    "#0d9488",
    "#38bdf8",
    "#f59e0b",
    "#8b5cf6",
    "#94a3b8",
  ];

  const totalEmployees = departmentData.reduce(
    (total, department) => total + department.value,
    0
  );

  return (
    <section className="ws-analytics">

      <div className="ws-analytics-heading">
        <h2>Dashboard Analytics</h2>
        <p>Workforce insights and employee statistics</p>
      </div>

      <div className="ws-charts-grid">

        {/* Attendance Bar Chart */}

        <div className="ws-chart-card">
          <h3>Attendance Overview</h3>
          <p>Weekly employee attendance</p>

          <ResponsiveContainer width="100%" height={300}>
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
                domain={[0, 120]}
                tickLine={false}
                axisLine={false}
              />

              <Tooltip />

              <Legend />

              <Bar
                dataKey="present"
                name="Present"
                fill="#0d9488"
                radius={[5, 5, 0, 0]}
                barSize={25}
              />

              <Bar
                dataKey="absent"
                name="Absent"
                fill="#fb7185"
                radius={[5, 5, 0, 0]}
                barSize={25}
              />

            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Department Doughnut Chart */}

        <div className="ws-chart-card">
          <h3>Department Distribution</h3>
          <p>Employees by department</p>

          <ResponsiveContainer width="100%" height={300}>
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
              >
                {departmentData.map((entry, index) => (
                  <Cell
                    key={entry.name}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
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
        </div>

      </div>
    </section>
  );
}

export default DashboardCharts;
