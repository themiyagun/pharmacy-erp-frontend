import { useState, useRef } from "react";
import { useReactToPrint } from "react-to-print"; //printing library for react
import api from "../api/axios";
import toast from "react-hot-toast";
import { format } from "date-fns";

const PAYMENT_METHODS = ["Cash", "Card", "UPI", "Credit"];

export default function Billing() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [amountPaid, setAmountPaid] = useState("");
  const [discount, setDiscount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [lastInvoice, setLastInvoice] = useState(null);
  const printRef = useRef();

  const handlePrint = useReactToPrint({ content: () => printRef.current });

  // Search medicines
  const searchMedicines = async (q) => {
    setSearch(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const { data } = await api.get(`/medicines?search=${q}&limit=8`);
      setSearchResults(data.data);
    } catch {
      setSearchResults([]);
    }
  };

  // Lookup customer by phone
  const lookupCustomer = async () => {
    if (!customerPhone.trim()) return;
    try {
      const { data } = await api.get(`/customers/search/${customerPhone}`);
      setCustomer(data.data);
      toast.success(`Customer: ${data.data.name}`);
    } catch {
      setCustomer(null);
      toast.error("Customer not found");
    }
  };

  // Add medicine to bill
  const addItem = (medicine) => {
    if (medicine.stock === 0) {
      toast.error("Out of stock");
      return;
    }
    const exists = items.find((i) => i.medicine === medicine._id);
    if (exists) {
      if (exists.quantity >= medicine.stock) {
        toast.error("Max stock reached");
        return;
      }
      setItems(
        items.map((i) =>
          i.medicine === medicine._id
            ? {
                ...i,
                quantity: i.quantity + 1,
                subtotal: (i.quantity + 1) * i.sellingPrice,
              }
            : i,
        ),
      );
    } else {
      setItems([
        ...items,
        {
          medicine: medicine._id,
          medicineName: medicine.name,
          batchNumber: medicine.batchNumber,
          quantity: 1,
          unit: medicine.unit,
          sellingPrice: medicine.sellingPrice,
          gstRate: medicine.gstRate,
          discount: 0,
          subtotal: medicine.sellingPrice,
          maxStock: medicine.stock,
        },
      ]);
    }
    setSearch("");
    setSearchResults([]);
  };

  const updateQty = (id, qty) => {
    const item = items.find((i) => i.medicine === id);
    if (qty < 1) {
      removeItem(id);
      return;
    }
    if (qty > item.maxStock) {
      toast.error("Exceeds stock");
      return;
    }
    setItems(
      items.map((i) =>
        i.medicine === id
          ? { ...i, quantity: qty, subtotal: qty * i.sellingPrice }
          : i,
      ),
    );
  };

  const removeItem = (id) => setItems(items.filter((i) => i.medicine !== id));

  // Calculations
  const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
  const discountAmt = (subtotal * discount) / 100;
  const gstAmt = items.reduce((s, i) => s + (i.subtotal * i.gstRate) / 100, 0);
  const total = subtotal - discountAmt + gstAmt;
  const change = parseFloat(amountPaid || 0) - total;

  const handleSubmit = async () => {
    if (items.length === 0) {
      toast.error("Add items to bill");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post("/invoices", {
        items: items.map(({ maxStock, ...i }) => i),
        customer: customer?._id,
        customerName: customer?.name,
        customerPhone: customer?.phone || customerPhone,
        subtotal,
        discountAmount: discountAmt,
        gstAmount: gstAmt,
        totalAmount: total,
        paymentMethod,
        paymentStatus: "Paid",
        amountPaid: parseFloat(amountPaid) || total,
        changeAmount: Math.max(0, change),
      });
      setLastInvoice(data.data);
      toast.success(`Invoice ${data.data.invoiceNumber} created!`);
      // Reset
      setItems([]);
      setCustomer(null);
      setCustomerPhone("");
      setAmountPaid("");
      setDiscount(0);
      setPaymentMethod("Cash");
    } catch (err) {
      toast.error(err.response?.data?.message || "Billing failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Left: Item Search + List */}
      <div className="flex-1 flex flex-col p-6 overflow-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">🧾 New Bill</h1>

        {/* Medicine Search */}
        <div className="relative mb-4">
          <input
            className="input pl-10 text-base"
            placeholder="Search medicine by name or barcode..."
            value={search}
            onChange={(e) => searchMedicines(e.target.value)}
          />
          <span className="absolute left-3 top-2.5 text-gray-400">🔍</span>
          {searchResults.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-white rounded-xl shadow-xl border border-gray-100 divide-y divide-gray-50 max-h-64 overflow-y-auto">
              {searchResults.map((m) => (
                <button
                  key={m._id}
                  onClick={() => addItem(m)}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 flex justify-between items-center"
                >
                  <div>
                    <p className="font-medium text-sm">{m.name}</p>
                    <p className="text-xs text-gray-400">
                      {m.category} · Stock: {m.stock} {m.unit}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary-600">
                      Rs.{m.sellingPrice}
                    </p>
                    {m.stock === 0 && (
                      <span className="badge-red text-xs">Out</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Customer Lookup */}
        <div className="flex gap-2 mb-4">
          <input
            className="input flex-1"
            placeholder="Customer phone (optional)"
            value={customerPhone}
            onChange={(e) => {
              setCustomerPhone(e.target.value);
              if (!e.target.value) setCustomer(null);
            }}
          />
          <button
            onClick={lookupCustomer}
            className="btn-secondary whitespace-nowrap"
          >
            Find Customer
          </button>
        </div>
        {customer && (
          <div className="mb-4 px-4 py-2 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800 flex justify-between">
            <span>
              👤 {customer.name} — {customer.phone}
            </span>
            <button
              onClick={() => setCustomer(null)}
              className="text-green-600 hover:text-green-800"
            >
              ✕
            </button>
          </div>
        )}

        {/* Items Table */}
        <div className="card flex-1 overflow-auto p-0">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 py-16">
              <p className="text-4xl mb-3">🛒</p>
              <p>Search and add medicines above</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">
                    Medicine
                  </th>
                  <th className="px-4 py-3 font-medium text-gray-600">Qty</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Price</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Total</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {items.map((item) => (
                  <tr key={item.medicine} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium">{item.medicineName}</p>
                      {item.batchNumber && (
                        <p className="text-xs text-gray-400">
                          Batch: {item.batchNumber}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-center">
                        <button
                          onClick={() =>
                            updateQty(item.medicine, item.quantity - 1)
                          }
                          className="w-6 h-6 rounded bg-gray-100 hover:bg-gray-200 text-sm"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) =>
                            updateQty(
                              item.medicine,
                              parseInt(e.target.value) || 1,
                            )
                          }
                          className="w-12 text-center border border-gray-200 rounded text-sm py-0.5"
                        />
                        <button
                          onClick={() =>
                            updateQty(item.medicine, item.quantity + 1)
                          }
                          className="w-6 h-6 rounded bg-gray-100 hover:bg-gray-200 text-sm"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      Rs.{item.sellingPrice}
                    </td>
                    <td className="px-4 py-3 text-center font-medium">
                      Rs.{item.subtotal.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => removeItem(item.medicine)}
                        className="text-red-400 hover:text-red-600"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Right: Payment Summary */}
      <div className="w-80 bg-white border-l border-gray-100 flex flex-col p-5 gap-4">
        <h2 className="font-semibold text-gray-800 text-lg">Payment Summary</h2>

        {/* Discount */}
        <div>
          <label className="label">Discount (%)</label>
          <input
            type="number"
            min="0"
            max="100"
            className="input"
            value={discount}
            onChange={(e) =>
              setDiscount(Math.min(100, parseFloat(e.target.value) || 0))
            }
          />
        </div>

        {/* Payment Method */}
        <div>
          <label className="label">Payment Method</label>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m}
                onClick={() => setPaymentMethod(m)}
                className={`py-2 rounded-lg text-sm font-medium border transition-colors ${
                  paymentMethod === m
                    ? "bg-primary-600 text-white border-primary-600"
                    : "bg-white text-gray-600 border-gray-200 hover:border-primary-300"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between text-gray-600">
            <span>Subtotal</span>
            <span>Rs.{subtotal.toFixed(2)}</span>
          </div>
          {discountAmt > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Discount ({discount}%)</span>
              <span>−Rs.{discountAmt.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-gray-600">
            <span>GST</span>
            <span>Rs.{gstAmt.toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-bold text-base border-t border-gray-200 pt-2 mt-2">
            <span>Total</span>
            <span className="text-primary-600">Rs.{total.toFixed(2)}</span>
          </div>
        </div>

        {/* Amount Paid */}
        {paymentMethod === "Cash" && (
          <div>
            <label className="label">Amount Received (Rs.)</label>
            <input
              type="number"
              className="input"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              placeholder={`Rs.${total.toFixed(2)}`}
            />
            {change > 0 && (
              <p className="text-green-600 font-semibold text-sm mt-1">
                Change: Rs.{change.toFixed(2)}
              </p>
            )}
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={submitting || items.length === 0}
          className="btn-primary w-full py-3 text-base mt-auto"
        >
          {submitting ? "Processing..." : `💳 Charge Rs.${total.toFixed(2)}`}
        </button>

        {lastInvoice && (
          <button
            onClick={handlePrint}
            className="btn-secondary w-full py-2 text-sm"
          >
            🖨️ Print Last Bill
          </button>
        )}
      </div>

      {/* Hidden Print Template */}
      {lastInvoice && (
        <div className="hidden">
          <div
            ref={printRef}
            className="p-8 max-w-sm mx-auto text-sm font-mono"
          >
            <div className="text-center mb-4">
              <h2 className="font-bold text-lg">PharmaCare</h2>
              <p className="text-xs text-gray-500">
                Invoice #{lastInvoice.invoiceNumber}
              </p>
              <p className="text-xs">
                {format(
                  new Date(lastInvoice.createdAt),
                  "dd MMM yyyy, hh:mm a",
                )}
              </p>
            </div>
            <div className="mb-3 pb-3 border-b">
              <p>Customer: {lastInvoice.customerName}</p>
              {lastInvoice.customerPhone && (
                <p>Phone: {lastInvoice.customerPhone}</p>
              )}
            </div>
            <table className="w-full mb-3">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-1">Item</th>
                  <th>Qty</th>
                  <th className="text-right">Amt</th>
                </tr>
              </thead>
              <tbody>
                {lastInvoice.items?.map((item, i) => (
                  <tr key={i}>
                    <td className="py-0.5">{item.medicineName}</td>
                    <td className="text-center">{item.quantity}</td>
                    <td className="text-right">
                      Rs.{item.subtotal?.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t pt-2 space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>Rs.{lastInvoice.subtotal?.toFixed(2)}</span>
              </div>
              {lastInvoice.discountAmount > 0 && (
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>−Rs.{lastInvoice.discountAmount?.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>GST</span>
                <span>Rs.{lastInvoice.gstAmount?.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold border-t pt-1">
                <span>TOTAL</span>
                <span>Rs.{lastInvoice.totalAmount?.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Payment</span>
                <span>{lastInvoice.paymentMethod}</span>
              </div>
            </div>
            <div className="text-center mt-4 text-xs text-gray-500">
              Thank you for your purchase!
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
