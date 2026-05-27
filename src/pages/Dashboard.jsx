import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import api from "../api/axios";
import { format } from "date-fns";

const StatCard = ({ label, value, sub, icon, color }) => (
  <div className="card flex items-start gap-4">
    <div
      className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${color}`}
    >
      {icon}
    </div>
    <div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  </div>
);

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [alerts, setAlerts] = useState({ lowStock: [], expiring: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, lowStockRes, expiringRes] = await Promise.all([
          //promise all to make api calls in parallel-it can faster the loading time
          api.get("/invoices/stats/dashboard"),
          api.get("/medicines/alerts/low-stock"),
          api.get("/medicines/alerts/expiring"),
        ]);
        setStats(statsRes.data.data);
        setAlerts({
          lowStock: lowStockRes.data.data,
          expiring: expiringRes.data.data,
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading)
    return (
      <div className="flex items-center justify-center h-full min-h-screen">
        <div className="text-center">
          <div className="text-4xl animate-bounce mb-2">💊</div>
          <p className="text-gray-500">Loading dashboard...</p>
        </div>
      </div>
    );

  const chartData =
    stats?.salesChart?.map((d) => ({
      date: format(new Date(d._id), "MMM dd"),
      sales: d.total,
      orders: d.count,
    })) || [];

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm">
            {format(new Date(), "EEEE, MMMM d, yyyy")}
          </p>
        </div>
        <Link to="/billing" className="btn-primary flex items-center gap-2">
          <span>🧾</span> New Bill
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Today's Sales"
          value={`Rs.${(stats?.todaySales?.total || 0).toLocaleString()}`}
          sub={`${stats?.todaySales?.count || 0} invoices`}
          icon="💰"
          color="bg-green-100"
        />
        <StatCard
          label="Monthly Revenue"
          value={`Rs.${(stats?.monthSales?.total || 0).toLocaleString()}`}
          sub={`${stats?.monthSales?.count || 0} invoices`}
          icon="📅"
          color="bg-blue-100"
        />
        <StatCard
          label="Pending Payments"
          value={`Rs.${(stats?.pendingPayments?.total || 0).toLocaleString()}`}
          sub={`${stats?.pendingPayments?.count || 0} pending`}
          icon="⏳"
          color="bg-yellow-100"
        />
        <StatCard
          label="Low Stock Alerts"
          value={alerts.lowStock.length}
          sub={`${alerts.expiring.length} expiring soon`}
          icon="⚠️"
          color="bg-red-100"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Sales Chart */}
        <div className="card xl:col-span-2">
          <h2 className="font-semibold text-gray-800 mb-4">
            Sales – Last 7 Days
          </h2>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(v) => [`Rs.${v.toLocaleString()}`, "Revenue"]}
                />
                <Bar dataKey="sales" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-gray-400 text-sm">
              No sales data yet
            </div>
          )}
        </div>

        {/* Top Medicines */}
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-4">
            Top Selling (This Month)
          </h2>
          {stats?.topMedicines?.length > 0 ? (
            <div className="space-y-3">
              {stats.topMedicines.map((m, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 bg-primary-100 text-primary-700 rounded-full text-xs flex items-center justify-center font-bold">
                      {i + 1}
                    </span>
                    <span className="text-sm text-gray-700 truncate max-w-[130px]">
                      {m._id}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{m.totalQty} units</p>
                    <p className="text-xs text-gray-400">
                      Rs.{m.totalRevenue?.toFixed(0)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-sm text-center mt-8">
              No data this month
            </p>
          )}
        </div>
      </div>

      {/* Alerts */}
      {(alerts.lowStock.length > 0 || alerts.expiring.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          {alerts.lowStock.length > 0 && (
            <div className="card border-l-4 border-red-400">
              <h3 className="font-semibold text-red-700 mb-3">
                🔴 Low Stock ({alerts.lowStock.length})
              </h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {alerts.lowStock.slice(0, 5).map((m) => (
                  <div key={m._id} className="flex justify-between text-sm">
                    <span className="text-gray-700">{m.name}</span>
                    <span
                      className={`font-medium ${m.stock === 0 ? "text-red-600" : "text-orange-500"}`}
                    >
                      {m.stock} {m.unit}
                    </span>
                  </div>
                ))}
              </div>
              <Link
                to="/inventory"
                className="text-xs text-primary-600 hover:underline mt-2 block"
              >
                View all →
              </Link>
            </div>
          )}
          {alerts.expiring.length > 0 && (
            <div className="card border-l-4 border-yellow-400">
              <h3 className="font-semibold text-yellow-700 mb-3">
                ⚠️ Expiring Soon ({alerts.expiring.length})
              </h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {alerts.expiring.slice(0, 5).map((m) => (
                  <div key={m._id} className="flex justify-between text-sm">
                    <span className="text-gray-700">{m.name}</span>
                    <span className="text-yellow-600 font-medium">
                      {format(new Date(m.expiryDate), "dd MMM yyyy")}
                    </span>
                  </div>
                ))}
              </div>
              <Link
                to="/inventory"
                className="text-xs text-primary-600 hover:underline mt-2 block"
              >
                View all →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
