import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import api from "../api/axios";
import { format, subDays } from "date-fns";

const COLORS = ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function Reports() {
  const [invoices, setInvoices] = useState([]);
  const [stats, setStats] = useState(null);
  const [startDate, setStartDate] = useState(
    format(subDays(new Date(), 30), "yyyy-MM-dd"),
  );
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [loading, setLoading] = useState(false);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const [invRes, statsRes] = await Promise.all([
        api.get(
          `/invoices?startDate=${startDate}&endDate=${endDate}&limit=1000`,
        ),
        api.get("/invoices/stats/dashboard"),
      ]);
      setInvoices(invRes.data.data);
      setStats(statsRes.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [startDate, endDate]);

  // Aggregate by day
  const dailySales = invoices.reduce((acc, inv) => {
    const day = format(new Date(inv.createdAt), "MMM dd");
    if (!acc[day]) acc[day] = { date: day, total: 0, count: 0 };
    acc[day].total += inv.totalAmount;
    acc[day].count += 1;
    return acc;
  }, {});
  const dailyData = Object.values(dailySales).slice(-14);

  // Payment method breakdown
  const paymentBreakdown = invoices.reduce((acc, inv) => {
    acc[inv.paymentMethod] = (acc[inv.paymentMethod] || 0) + 1;
    return acc;
  }, {});
  const pieData = Object.entries(paymentBreakdown).map(([name, value]) => ({
    name,
    value,
  }));

  const totalRevenue = invoices
    .filter((i) => i.status === "active")
    .reduce((s, i) => s + i.totalAmount, 0);
  const avgBill = invoices.length
    ? (totalRevenue / invoices.length).toFixed(2)
    : 0;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">📈 Reports</h1>

      {/* Date Filter */}
      <div className="card mb-6 flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-600">From</label>
          <input
            type="date"
            className="input w-40"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-600">To</label>
          <input
            type="date"
            className="input w-40"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <span className="text-sm text-gray-400">
          {invoices.length} invoices in range
        </span>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          {
            label: "Total Revenue",
            value: `Rs.${totalRevenue.toLocaleString()}`,
            icon: "💰",
          },
          { label: "Total Bills", value: invoices.length, icon: "🧾" },
          { label: "Average Bill", value: `Rs.${avgBill}`, icon: "📊" },
          {
            label: "This Month",
            value: `Rs.${(stats?.monthSales?.total || 0).toLocaleString()}`,
            icon: "📅",
          },
        ].map((s) => (
          <div key={s.label} className="card text-center">
            <p className="text-2xl mb-1">{s.icon}</p>
            <p className="text-xl font-bold">{s.value}</p>
            <p className="text-xs text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        {/* Daily Sales Chart */}
        <div className="card xl:col-span-2">
          <h2 className="font-semibold mb-4">Daily Sales Trend</h2>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(v) => [`Rs.${v.toLocaleString()}`, "Revenue"]}
              />
              <Line
                type="monotone"
                dataKey="total"
                stroke="#0ea5e9"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Payment Breakdown */}
        <div className="card">
          <h2 className="font-semibold mb-4">Payment Methods</h2>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="45%"
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-gray-400 text-sm">
              No data
            </div>
          )}
        </div>
      </div>

      {/* Recent Invoices Table */}
      <div className="card p-0">
        <div className="p-4 border-b">
          <h2 className="font-semibold">Invoice List</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">
                  Invoice #
                </th>
                <th className="px-4 py-3 font-medium text-gray-600">
                  Customer
                </th>
                <th className="px-4 py-3 font-medium text-gray-600">Date</th>
                <th className="px-4 py-3 font-medium text-gray-600">Payment</th>
                <th className="px-4 py-3 font-medium text-gray-600">Amount</th>
                <th className="px-4 py-3 font-medium text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {invoices.slice(0, 50).map((inv) => (
                <tr key={inv._id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 font-mono text-xs text-gray-600">
                    {inv.invoiceNumber}
                  </td>
                  <td className="px-4 py-2">{inv.customerName}</td>
                  <td className="px-4 py-2 text-gray-500">
                    {format(new Date(inv.createdAt), "dd MMM yy, hh:mm a")}
                  </td>
                  <td className="px-4 py-2">
                    <span className="badge-blue">{inv.paymentMethod}</span>
                  </td>
                  <td className="px-4 py-2 font-medium">
                    Rs.{inv.totalAmount?.toFixed(2)}
                  </td>
                  <td className="px-4 py-2">
                    <span
                      className={
                        inv.paymentStatus === "Paid"
                          ? "badge-green"
                          : "badge-yellow"
                      }
                    >
                      {inv.paymentStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
