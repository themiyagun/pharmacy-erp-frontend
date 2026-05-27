import { useState, useEffect } from "react";
import api from "../api/axios";
import toast from "react-hot-toast";
import { format } from "date-fns";

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  gender: "",
  dateOfBirth: "",
  notes: "",
  address: { street: "", city: "", state: "", pincode: "" },
};

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [selected, setSelected] = useState(null);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/customers?search=${search}`);
      setCustomers(data.data);
    } catch {
      toast.error("Failed to load customers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [search]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowModal(true);
  };
  const openEdit = (c) => {
    setEditing(c._id);
    setForm({
      ...c,
      dateOfBirth: c.dateOfBirth ? c.dateOfBirth.split("T")[0] : "",
    });
    setShowModal(true);
  };

  const openProfile = async (c) => {
    try {
      const { data } = await api.get(`/customers/${c._id}`);
      setSelected(data.data);
    } catch {
      toast.error("Failed to load profile");
    }
  };

  const handleSave = async () => {
    try {
      if (editing) {
        await api.put(`/customers/${editing}`, form);
        toast.success("Customer updated");
      } else {
        await api.post("/customers", form);
        toast.success("Customer added");
      }
      setShowModal(false);
      fetchCustomers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Save failed");
    }
  };

  const f = (key, val) => setForm({ ...form, [key]: val });
  const fa = (key, val) =>
    setForm({ ...form, address: { ...form.address, [key]: val } });

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">👥 Customers</h1>
        <button onClick={openAdd} className="btn-primary">
          + Add Customer
        </button>
      </div>

      <div className="relative mb-4 max-w-md">
        <input
          className="input pl-9"
          placeholder="Search by name, phone or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="absolute left-3 top-2.5 text-gray-400">🔍</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {loading ? (
          <p className="text-gray-400 col-span-3 text-center py-12">
            Loading...
          </p>
        ) : customers.length === 0 ? (
          <p className="text-gray-400 col-span-3 text-center py-12">
            No customers found
          </p>
        ) : (
          customers.map((c) => (
            <div
              key={c._id}
              className="card hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => openProfile(c)}
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center font-bold">
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-sm text-gray-500">{c.phone}</p>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(c);
                  }}
                  className="text-xs text-primary-500 hover:text-primary-700 font-medium"
                >
                  Edit
                </button>
              </div>
              <div className="mt-3 flex gap-4 text-sm">
                <div>
                  <p className="text-gray-400 text-xs">Total Spent</p>
                  <p className="font-medium">
                    Rs.{c.totalSpent?.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs">Purchases</p>
                  <p className="font-medium">{c.totalPurchases}</p>
                </div>
                {c.loyaltyPoints > 0 && (
                  <div>
                    <p className="text-gray-400 text-xs">Points</p>
                    <p className="font-medium text-yellow-600">
                      ⭐ {c.loyaltyPoints}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Customer Profile Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="p-6 border-b flex justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-xl font-bold">
                  {selected.name.charAt(0)}
                </div>
                <div>
                  <h2 className="font-bold text-lg">{selected.name}</h2>
                  <p className="text-gray-500 text-sm">{selected.phone}</p>
                </div>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="text-center p-3 bg-gray-50 rounded-xl">
                  <p className="text-2xl font-bold text-primary-600">
                    Rs.{selected.totalSpent?.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500">Total Spent</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-xl">
                  <p className="text-2xl font-bold">
                    {selected.totalPurchases}
                  </p>
                  <p className="text-xs text-gray-500">Purchases</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-xl">
                  <p className="text-2xl font-bold text-yellow-600">
                    ⭐{selected.loyaltyPoints}
                  </p>
                  <p className="text-xs text-gray-500">Points</p>
                </div>
              </div>
              {selected.recentInvoices?.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3 text-sm text-gray-600">
                    Recent Invoices
                  </h3>
                  <div className="space-y-2">
                    {selected.recentInvoices.map((inv) => (
                      <div
                        key={inv._id}
                        className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded-lg"
                      >
                        <span className="font-mono text-xs text-gray-500">
                          {inv.invoiceNumber}
                        </span>
                        <span className="font-medium">
                          Rs.{inv.totalAmount?.toFixed(2)}
                        </span>
                        <span className="text-xs text-gray-400">
                          {format(new Date(inv.createdAt), "dd MMM yy")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex justify-between">
              <h2 className="font-bold text-lg">
                {editing ? "Edit Customer" : "Add Customer"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            <div className="p-6 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="label">Full Name *</label>
                  <input
                    className="input"
                    value={form.name}
                    onChange={(e) => f("name", e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Phone *</label>
                  <input
                    className="input"
                    value={form.phone}
                    onChange={(e) => f("phone", e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input
                    className="input"
                    value={form.email}
                    onChange={(e) => f("email", e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Gender</label>
                  <select
                    className="input"
                    value={form.gender}
                    onChange={(e) => f("gender", e.target.value)}
                  >
                    <option value="">Select</option>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="label">Date of Birth</label>
                  <input
                    type="date"
                    className="input"
                    value={form.dateOfBirth}
                    onChange={(e) => f("dateOfBirth", e.target.value)}
                  />
                </div>
                <div className="col-span-2">
                  <label className="label">Street</label>
                  <input
                    className="input"
                    value={form.address?.street}
                    onChange={(e) => fa("street", e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">City</label>
                  <input
                    className="input"
                    value={form.address?.city}
                    onChange={(e) => fa("city", e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Pincode</label>
                  <input
                    className="input"
                    value={form.address?.pincode}
                    onChange={(e) => fa("pincode", e.target.value)}
                  />
                </div>
                <div className="col-span-2">
                  <label className="label">Notes</label>
                  <textarea
                    className="input"
                    rows="2"
                    value={form.notes}
                    onChange={(e) => f("notes", e.target.value)}
                  />
                </div>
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
                Save Customer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
