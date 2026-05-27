import { useState, useEffect } from "react";
import api from "../api/axios";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { format } from "date-fns";

const CATEGORIES = [
  "Tablet",
  "Capsule",
  "Syrup",
  "Injection",
  "Cream",
  "Drops",
  "Other",
];
const GST_RATES = [0, 5, 12, 18];

const emptyForm = {
  name: "",
  genericName: "",
  category: "Tablet",
  manufacturer: "",
  batchNumber: "",
  barcode: "",
  purchasePrice: "",
  sellingPrice: "",
  stock: "",
  unit: "pcs",
  lowStockAlert: 10,
  expiryDate: "",
  gstRate: 12,
  description: "",
};

export default function Inventory() {
  const { isAdmin } = useAuth();
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchMedicines = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (search) params.set("search", search);
      if (category) params.set("category", category);
      const { data } = await api.get(`/medicines?${params}`);
      setMedicines(data.data);
      setTotal(data.total);
    } catch {
      toast.error("Failed to load inventory");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, [search, category, page]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowModal(true);
  };
  const openEdit = (m) => {
    setEditing(m._id);
    setForm({
      ...m,
      expiryDate: m.expiryDate ? m.expiryDate.split("T")[0] : "",
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      if (editing) {
        await api.put(`/medicines/${editing}`, form);
        toast.success("Medicine updated");
      } else {
        await api.post("/medicines", form);
        toast.success("Medicine added");
      }
      setShowModal(false);
      fetchMedicines();
    } catch (err) {
      toast.error(err.response?.data?.message || "Save failed");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Remove this medicine from inventory?")) return;
    try {
      await api.delete(`/medicines/${id}`);
      toast.success("Removed");
      fetchMedicines();
    } catch {
      toast.error("Delete failed");
    }
  };

  const stockBadge = (m) => {
    if (m.stock === 0) return <span className="badge-red">Out of Stock</span>;
    if (m.stock <= m.lowStockAlert)
      return <span className="badge-yellow">Low Stock</span>;
    return <span className="badge-green">In Stock</span>;
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">💊 Inventory</h1>
          <p className="text-gray-500 text-sm">{total} medicines total</p>
        </div>
        {isAdmin() && (
          <button onClick={openAdd} className="btn-primary">
            + Add Medicine
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-4">
        <div className="relative flex-1 max-w-md">
          <input
            className="input pl-9"
            placeholder="Search by name, generic name or barcode..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <span className="absolute left-3 top-2.5 text-gray-400 text-sm">
            🔍
          </span>
        </div>
        <select
          className="input w-40"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">
                  Medicine
                </th>
                <th className="px-4 py-3 font-medium text-gray-600">
                  Category
                </th>
                <th className="px-4 py-3 font-medium text-gray-600">Stock</th>
                <th className="px-4 py-3 font-medium text-gray-600">
                  Sell Price
                </th>
                <th className="px-4 py-3 font-medium text-gray-600">Expiry</th>
                <th className="px-4 py-3 font-medium text-gray-600">Status</th>
                {isAdmin() && <th className="px-4 py-3"></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : medicines.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-gray-400">
                    No medicines found
                  </td>
                </tr>
              ) : (
                medicines.map((m) => (
                  <tr key={m._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium">{m.name}</p>
                      {m.genericName && (
                        <p className="text-xs text-gray-400">{m.genericName}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="badge-blue">{m.category}</span>
                    </td>
                    <td className="px-4 py-3 text-center font-medium">
                      {m.stock} {m.unit}
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-primary-600">
                      Rs.{m.sellingPrice}
                    </td>
                    <td className="px-4 py-3 text-center text-gray-500">
                      {m.expiryDate
                        ? format(new Date(m.expiryDate), "MMM yyyy")
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-center">{stockBadge(m)}</td>
                    {isAdmin() && (
                      <td className="px-4 py-3">
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => openEdit(m)}
                            className="text-primary-500 hover:text-primary-700 text-xs font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(m._id)}
                            className="text-red-400 hover:text-red-600 text-xs font-medium"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex justify-between items-center mt-4 text-sm">
        <span className="text-gray-500">
          Showing {medicines.length} of {total}
        </span>
        <div className="flex gap-2">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="btn-secondary py-1 px-3 disabled:opacity-40"
          >
            ← Prev
          </button>
          <button
            disabled={medicines.length < 15}
            onClick={() => setPage((p) => p + 1)}
            className="btn-secondary py-1 px-3 disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex justify-between items-center">
              <h2 className="font-bold text-lg">
                {editing ? "Edit Medicine" : "Add Medicine"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                ✕
              </button>
            </div>
            <div className="p-6 grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label">Medicine Name *</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Generic Name</label>
                <input
                  className="input"
                  value={form.genericName}
                  onChange={(e) =>
                    setForm({ ...form, genericName: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label">Category</label>
                <select
                  className="input"
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Manufacturer</label>
                <input
                  className="input"
                  value={form.manufacturer}
                  onChange={(e) =>
                    setForm({ ...form, manufacturer: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label">Batch Number</label>
                <input
                  className="input"
                  value={form.batchNumber}
                  onChange={(e) =>
                    setForm({ ...form, batchNumber: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label">Purchase Price (Rs.) *</label>
                <input
                  type="number"
                  className="input"
                  value={form.purchasePrice}
                  onChange={(e) =>
                    setForm({ ...form, purchasePrice: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label">Selling Price (Rs.) *</label>
                <input
                  type="number"
                  className="input"
                  value={form.sellingPrice}
                  onChange={(e) =>
                    setForm({ ...form, sellingPrice: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label">Stock Quantity *</label>
                <input
                  type="number"
                  className="input"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Unit</label>
                <input
                  className="input"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                />
              </div>
              <div>
                <label className="label">GST Rate (%)</label>
                <select
                  className="input"
                  value={form.gstRate}
                  onChange={(e) =>
                    setForm({ ...form, gstRate: parseInt(e.target.value) })
                  }
                >
                  {GST_RATES.map((r) => (
                    <option key={r} value={r}>
                      {r}%
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Low Stock Alert (qty)</label>
                <input
                  type="number"
                  className="input"
                  value={form.lowStockAlert}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      lowStockAlert: parseInt(e.target.value),
                    })
                  }
                />
              </div>
              <div>
                <label className="label">Expiry Date</label>
                <input
                  type="date"
                  className="input"
                  value={form.expiryDate}
                  onChange={(e) =>
                    setForm({ ...form, expiryDate: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="label">Barcode</label>
                <input
                  className="input"
                  value={form.barcode}
                  onChange={(e) =>
                    setForm({ ...form, barcode: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="p-6 border-t flex gap-3 justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button onClick={handleSave} className="btn-primary">
                Save Medicine
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
